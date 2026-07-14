"""Load Socrata datasets into bronze.* with watermarks and run logging.

Usage:
  python ingest/load_bronze.py --dataset 311 --mode full
  python ingest/load_bronze.py --dataset 311 --mode incremental
  python ingest/load_bronze.py --dataset 311 --mode full --max-rows 5000  # smoke
"""

from __future__ import annotations

import argparse
import json
import logging
import os
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import psycopg2
import psycopg2.extras
import yaml
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from ingest.soda_client import SocrataClient  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

UPSERT_311 = """
INSERT INTO bronze.socrata_311_cases (service_request_id, payload, ingested_at, source_updated_at)
VALUES (%(pk)s, %(payload)s::jsonb, NOW(), %(source_updated_at)s)
ON CONFLICT (service_request_id) DO UPDATE SET
    payload = EXCLUDED.payload,
    ingested_at = EXCLUDED.ingested_at,
    source_updated_at = EXCLUDED.source_updated_at
"""

UPSERT_POLICE = """
INSERT INTO bronze.socrata_police_incidents (incident_id, payload, ingested_at, source_updated_at)
VALUES (%(pk)s, %(payload)s::jsonb, NOW(), %(source_updated_at)s)
ON CONFLICT (incident_id) DO UPDATE SET
    payload = EXCLUDED.payload,
    ingested_at = EXCLUDED.ingested_at,
    source_updated_at = EXCLUDED.source_updated_at
"""


def load_config() -> dict[str, Any]:
    with (ROOT / "ingest" / "datasets.yaml").open() as f:
        return yaml.safe_load(f)


def connect() -> psycopg2.extensions.connection:
    return psycopg2.connect(
        host=os.getenv("POSTGRES_HOST", "localhost"),
        port=int(os.getenv("POSTGRES_PORT", "5432")),
        user=os.getenv("POSTGRES_USER", "datasf"),
        password=os.getenv("POSTGRES_PASSWORD", "datasf"),
        dbname=os.getenv("POSTGRES_DB", "datasf"),
    )


def parse_ts(value: Any) -> datetime | None:
    if value in (None, ""):
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    text = str(value).replace("Z", "+00:00")
    try:
        dt = datetime.fromisoformat(text)
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt


def get_watermark(cur: psycopg2.extensions.cursor, dataset_key: str) -> datetime | None:
    cur.execute(
        "SELECT cursor_value FROM bronze.ingest_watermarks WHERE dataset_key = %s",
        (dataset_key,),
    )
    row = cur.fetchone()
    return row[0] if row else None


def start_run(
    cur: psycopg2.extensions.cursor,
    run_id: uuid.UUID,
    dataset_key: str,
    mode: str,
    cursor_before: datetime | None,
) -> None:
    cur.execute(
        """
        INSERT INTO bronze.ingest_run_log
            (run_id, dataset_key, mode, status, started_at, cursor_before)
        VALUES (%s, %s, %s, 'running', NOW(), %s)
        """,
        (str(run_id), dataset_key, mode, cursor_before),
    )


def finish_run(
    cur: psycopg2.extensions.cursor,
    run_id: uuid.UUID,
    *,
    status: str,
    rows_fetched: int,
    rows_upserted: int,
    cursor_after: datetime | None,
    error_message: str | None = None,
) -> None:
    cur.execute(
        """
        UPDATE bronze.ingest_run_log
        SET status = %s,
            finished_at = NOW(),
            rows_fetched = %s,
            rows_upserted = %s,
            cursor_after = %s,
            error_message = %s
        WHERE run_id = %s
        """,
        (status, rows_fetched, rows_upserted, cursor_after, error_message, str(run_id)),
    )


def update_watermark(
    cur: psycopg2.extensions.cursor,
    dataset_key: str,
    cursor_column: str,
    cursor_value: datetime,
    rows_delta: int,
) -> None:
    cur.execute(
        """
        INSERT INTO bronze.ingest_watermarks
            (dataset_key, cursor_column, cursor_value, last_success_at, rows_loaded_total, updated_at)
        VALUES (%s, %s, %s, NOW(), %s, NOW())
        ON CONFLICT (dataset_key) DO UPDATE SET
            cursor_column = EXCLUDED.cursor_column,
            cursor_value = EXCLUDED.cursor_value,
            last_success_at = EXCLUDED.last_success_at,
            rows_loaded_total = bronze.ingest_watermarks.rows_loaded_total + EXCLUDED.rows_loaded_total,
            updated_at = NOW()
        """,
        (dataset_key, cursor_column, cursor_value, rows_delta),
    )


def row_to_params(ds: dict[str, Any], row: dict[str, Any]) -> dict[str, Any] | None:
    pk = row.get(ds["pk_column"])
    if pk in (None, ""):
        return None
    cursor_raw = row.get(ds["cursor_column"])
    return {
        "pk": str(pk),
        "payload": json.dumps(row),
        "source_updated_at": parse_ts(cursor_raw),
    }


def upsert_sql(dataset_key: str) -> str:
    if dataset_key == "311":
        return UPSERT_311
    if dataset_key == "police":
        return UPSERT_POLICE
    raise ValueError(f"No upsert SQL for dataset {dataset_key}")


def build_where(mode: str, cursor_column: str, watermark: datetime | None) -> str | None:
    if mode != "incremental":
        return None
    if watermark is None:
        return None
    stamp = watermark.strftime("%Y-%m-%dT%H:%M:%S")
    return f"{cursor_column} > '{stamp}'"


def load_dataset(dataset_key: str, mode: str, max_rows: int | None) -> None:
    cfg = load_config()
    if dataset_key not in cfg["datasets"]:
        raise SystemExit(f"Unknown dataset '{dataset_key}'")
    ds = cfg["datasets"][dataset_key]

    client = SocrataClient(
        base_url=cfg.get("socrata_base_url", "https://data.sfgov.org/resource"),
        app_token=os.getenv("SOCRATA_APP_TOKEN") or None,
    )

    run_id = uuid.uuid4()
    rows_fetched = 0
    rows_upserted = 0
    max_cursor: datetime | None = None
    sql = upsert_sql(dataset_key)
    watermark: datetime | None = None

    conn = connect()
    try:
        with conn:
            with conn.cursor() as cur:
                watermark = get_watermark(cur, dataset_key)
                if mode == "incremental" and watermark is None:
                    logger.info("No watermark found; falling back to full load")
                    mode = "full"
                start_run(cur, run_id, dataset_key, mode, watermark)

        where = build_where(mode, ds["cursor_column"], watermark if mode == "incremental" else None)
        order = f"{ds['cursor_column']} ASC"
        logger.info(
            "Starting %s load for %s (where=%s max_rows=%s)",
            mode,
            dataset_key,
            where,
            max_rows,
        )

        try:
            for page in client.iter_pages(
                ds["socrata_id"],
                page_size=ds.get("page_size", 1000),
                where=where,
                order=order,
                max_rows=max_rows,
            ):
                params_list = []
                for row in page:
                    rows_fetched += 1
                    params = row_to_params(ds, row)
                    if params is None:
                        continue
                    params_list.append(params)
                    ts = params["source_updated_at"]
                    if ts is not None and (max_cursor is None or ts > max_cursor):
                        max_cursor = ts

                if params_list:
                    with conn:
                        with conn.cursor() as cur:
                            psycopg2.extras.execute_batch(cur, sql, params_list, page_size=500)
                    rows_upserted += len(params_list)
                    logger.info(
                        "Upserted batch; fetched=%s upserted=%s",
                        rows_fetched,
                        rows_upserted,
                    )

            with conn:
                with conn.cursor() as cur:
                    # Never advance watermark on capped smoke loads (partial ASC window)
                    if max_cursor is not None and max_rows is None:
                        update_watermark(
                            cur,
                            dataset_key,
                            ds["cursor_column"],
                            max_cursor,
                            rows_upserted,
                        )
                    elif max_rows is not None:
                        logger.warning(
                            "Skipping watermark update because --max-rows=%s (smoke load)",
                            max_rows,
                        )
                    finish_run(
                        cur,
                        run_id,
                        status="success",
                        rows_fetched=rows_fetched,
                        rows_upserted=rows_upserted,
                        cursor_after=max_cursor if max_rows is None else None,
                    )
            logger.info(
                "Load success run_id=%s fetched=%s upserted=%s cursor=%s",
                run_id,
                rows_fetched,
                rows_upserted,
                max_cursor,
            )

        except Exception as exc:
            with conn:
                with conn.cursor() as cur:
                    finish_run(
                        cur,
                        run_id,
                        status="failed",
                        rows_fetched=rows_fetched,
                        rows_upserted=rows_upserted,
                        cursor_after=None,
                        error_message=str(exc)[:2000],
                    )
            logger.exception("Load failed run_id=%s", run_id)
            raise

    finally:
        conn.close()


def main() -> None:
    load_dotenv(ROOT / ".env")
    parser = argparse.ArgumentParser(description="Load bronze tables from DataSF")
    parser.add_argument("--dataset", default="311", choices=["311", "police"])
    parser.add_argument("--mode", default="incremental", choices=["full", "incremental"])
    parser.add_argument("--max-rows", type=int, default=None, help="Cap rows (smoke tests)")
    args = parser.parse_args()
    load_dataset(args.dataset, args.mode, args.max_rows)


if __name__ == "__main__":
    main()

"""Pull a small sample from a Socrata dataset and print column inspection notes.

Usage:
  python ingest/explore_dataset.py --dataset 311 --limit 100
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from collections import Counter
from pathlib import Path
from typing import Any

import yaml
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from ingest.soda_client import SocrataClient  # noqa: E402


def load_dataset_config(dataset_key: str) -> dict[str, Any]:
    path = ROOT / "ingest" / "datasets.yaml"
    with path.open() as f:
        cfg = yaml.safe_load(f)
    datasets = cfg["datasets"]
    if dataset_key not in datasets:
        raise SystemExit(f"Unknown dataset '{dataset_key}'. Choices: {list(datasets)}")
    return datasets[dataset_key]


def summarize_rows(rows: list[dict[str, Any]]) -> None:
    if not rows:
        print("No rows returned.")
        return

    keys = sorted({k for row in rows for k in row})
    print(f"\n=== Sample: {len(rows)} rows, {len(keys)} distinct columns ===\n")
    print("Columns:")
    for k in keys:
        non_null = sum(1 for r in rows if r.get(k) not in (None, ""))
        sample_val = next((r[k] for r in rows if r.get(k) not in (None, "")), None)
        preview = repr(sample_val)
        if len(preview) > 80:
            preview = preview[:77] + "..."
        print(f"  {k:45} non_null={non_null:3}/{len(rows)}  eg={preview}")

    nested = [k for k in keys if any(isinstance(r.get(k), (dict, list)) for r in rows)]
    if nested:
        print(f"\nNested / complex columns: {nested}")

    computed = [k for k in keys if k.startswith(":@")]
    if computed:
        print(f"Socrata computed regions ({len(computed)}): stored as-is in bronze JSONB")

    for col in ("status_description", "service_name", "source", "supervisor_district"):
        if col in keys:
            counts = Counter(str(r.get(col)) for r in rows)
            top = counts.most_common(5)
            print(f"\nTop {col}: {top}")

    for col in ("requested_datetime", "updated_datetime", "closed_date", "data_as_of"):
        if col in keys:
            vals = [r.get(col) for r in rows if r.get(col)]
            print(f"{col}: {len(vals)}/{len(rows)} present; sample={vals[0] if vals else None}")

    if "lat" in keys and "long" in keys:
        bad = 0
        missing = 0
        for r in rows:
            lat, lon = r.get("lat"), r.get("long")
            if lat in (None, "") or lon in (None, ""):
                missing += 1
                continue
            try:
                la, lo = float(lat), float(lon)
            except (TypeError, ValueError):
                bad += 1
                continue
            if not (37.7 <= la <= 37.85 and -122.55 <= lo <= -122.35):
                bad += 1
        print(f"\nGeo: missing={missing}, out_of_bbox_or_bad={bad} of {len(rows)}")


def main() -> None:
    load_dotenv(ROOT / ".env")
    parser = argparse.ArgumentParser(description="Explore a DataSF SODA dataset sample")
    parser.add_argument("--dataset", default="311", help="Key from ingest/datasets.yaml")
    parser.add_argument("--limit", type=int, default=100)
    parser.add_argument("--json-out", type=Path, default=None, help="Optional path to write raw JSON")
    args = parser.parse_args()

    ds = load_dataset_config(args.dataset)
    client = SocrataClient(app_token=os.getenv("SOCRATA_APP_TOKEN") or None)

    print(f"Fetching {args.limit} rows from {ds['socrata_id']} ({ds.get('resource_name')})...")
    pages = list(
        client.iter_pages(
            ds["socrata_id"],
            page_size=min(args.limit, ds.get("page_size", 1000)),
            order=f"{ds['cursor_column']} DESC",
            max_rows=args.limit,
        )
    )
    rows = [row for page in pages for row in page]

    if args.json_out:
        args.json_out.parent.mkdir(parents=True, exist_ok=True)
        args.json_out.write_text(json.dumps(rows, indent=2))
        print(f"Wrote raw sample to {args.json_out}")

    summarize_rows(rows)
    print("\nDone. Paste surprises into docs/build-journal.md.")


if __name__ == "__main__":
    main()

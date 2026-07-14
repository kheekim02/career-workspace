# Build journal

Session log for DataSF Civic Analytics Warehouse. Append after each work block.

---

## 2026-07-14 — Project scaffold

**Built:** Initial docs, Cursor skill, subagent, and rule in career-workspace.

**Confused me:** (fill in as you build)

**Decision (and what I rejected):** Starting with 311 + police only; deferring building permits to post-v1.

**Would do differently at work:**

**5-min explain topic for next session:** Why we chose DataSF 311 + police for a DE portfolio piece.

---

## 2026-07-14 — Phase 0 + 1: Docker, 311 explore, bronze ingest

**Built:**
- Repo layout per ARCHITECTURE (`ingest/`, `dbt/models/...`, `airflow/dags/`, `dashboard/`, `scripts/`)
- `docker-compose.yml` Postgres 16 with `ingest/sql/init_bronze.sql` (bronze tables + watermarks + run_log)
- `soda_client.py` (pagination, 429 exponential backoff)
- `explore_dataset.py` + `load_bronze.py` (full/incremental upsert, watermark only after success)
- ADR 001: cursor = `updated_datetime`
- Smoke: 500-row full load into `bronze.socrata_311_cases`; capped loads do **not** advance watermark

**Confused me / 311 sample surprises (n=100, ordered by `updated_datetime` DESC):**
- Confirmed ID `vw6y-z8j6`. Live sample had **24 columns**; older docs/examples show many `:@computed_region_*` fields that did **not** appear on recent rows. Store raw JSONB as-is.
- Nested objects: `point`, `point_geom`, `media_url` (not flat lat/lon only). Still have top-level `lat`/`long` (1/100 missing).
- `supervisor_district` arrives as float-like strings (`"6.0"`, historically `"9.00000"`). Cast/normalize in silver.
- `service_subtype` / `service_details` sometimes snake_case tokens (`garbage_and_debris`); `service_name` stays human labels.
- Status mix in latest 100: 64 Closed / 36 Open; `closed_date` null when open.
- Two “clocks”: case lifecycle (`requested_datetime`, `updated_datetime`, `closed_date`) vs platform (`data_as_of`, `data_loaded_at`). Do not watermark on platform fields.
- ASC full scrape starts in **2008**; recent activity is 2026. Smoke `--max-rows` with ASC would have wrongly set a 2008 watermark (fixed: skip watermark when capped).

**Decision (and what I rejected):** Watermark on `updated_datetime` (not `requested_datetime` / `closed_date` / `data_loaded_at`). Maps to GKA: idempotent upserts + resume-after-failure, but with an explicit cursor table.

**Would do differently at work:** App token + concurrent page workers; weekly full reconcile job; structured column typing in bronze only after schema contract from a catalog.

**5-min explain topic for next session:** Why bronze stores JSONB + PK extract, and where typing/geo bounds belong in dbt staging (Phase 2).

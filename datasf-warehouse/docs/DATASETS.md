# Datasets

Verify Socrata IDs on [data.sfgov.org](https://data.sfgov.org/) before hardcoding. IDs can change.

## Core (v1)

### 311 Service Requests

| Field | Value |
|-------|-------|
| Socrata ID | `vw6y-z8j6` (verified 2026-07-14) |
| Grain | one row per `service_request_id` |
| Incremental cursor | `updated_datetime` (see [ADR 001](decisions/001-311-incremental-cursor.md)) |

**Staging outputs:** `stg_311__cases` with parsed timestamps, normalized category/status, geo validation, `case_sk`.

**Geo validation:** SF bbox roughly lat 37.7–37.85, lon -122.55–-122.35. Flag invalid coords.

### Police Incident Reports

| Field | Value |
|-------|-------|
| Socrata ID | `wg3w-h783` (verify current) |
| Grain | one row per incident |
| Incremental cursor | report/update datetime (inspect API first) |

**Staging outputs:** `stg_police__incidents` with `incident_sk`, category normalization via seed mapping.

## Stretch (post-v1)

- Building Permits (`i98e-djp9`)

## Ingest patterns

```text
First run: full snapshot to bronze
Daily: $where=cursor_column > '{watermark}'
Pagination: $limit + $offset until empty
Rate limits: backoff on 429, document in soda_client.py
```

## Bronze tables

| Table | Purpose |
|-------|---------|
| `bronze.socrata_311_cases` | Raw 311 rows |
| `bronze.socrata_police_incidents` | Raw police rows |
| `bronze.ingest_watermarks` | Per-dataset cursor state |
| `bronze.ingest_run_log` | run_id, status, duration, errors |

## Exploration command (Phase 1 gate)

Before modeling, pull 100 rows and log surprises in `build-journal.md`:

```bash
python ingest/explore_dataset.py --dataset 311 --limit 100
```

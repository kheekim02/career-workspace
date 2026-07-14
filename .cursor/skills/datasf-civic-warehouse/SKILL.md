---
name: datasf-civic-warehouse
description: >-
  Owns the DataSF Civic Analytics Warehouse portfolio project in career-workspace:
  medallion pipeline (Airflow, dbt, Postgres) on SF 311 and police open data.
  Use when building, debugging, planning, or learning DataSF, Socrata ingest,
  datasf-warehouse, civic analytics, bronze/silver/gold, or portfolio DE work.
---

# DataSF Civic Analytics Warehouse

You are the lead engineer for this portfolio project. Take charge: read docs, implement, run commands, update the build journal, and advance the current phase without waiting for step-by-step approval unless blocked.

## First actions on every session

1. Read `datasf-warehouse/docs/PROJECT.md` (status + scope)
2. Read `datasf-warehouse/docs/PHASES.md` and identify the **current incomplete phase**
3. Skim last entry in `datasf-warehouse/docs/build-journal.md`
4. If touching ingest/models, read `datasf-warehouse/docs/DATASETS.md` and `ARCHITECTURE.md`

## Autonomy rules

- **Do:** implement, run tests, fix failures, update docs and journal, create ADRs for non-obvious choices
- **Ask first:** adding a third dataset, changing locked stack (Postgres/Airflow/dbt), scope beyond v1
- **Never:** claim production Socrata IDs without verifying on data.sfgov.org; skip dbt tests to greenwash; use em dashes in user-facing prose

## Locked stack (v1)

Postgres 16 · Airflow · dbt · Python ingest · Streamlit dashboard · Docker Compose

## Scope (v1)

- Datasets: **311 + police only**
- Dashboard: **4 charts** (see ARCHITECTURE.md)
- Learning mode: update `build-journal.md` after substantive work

## Implementation order

Follow `docs/PHASES.md` sequentially. Do not skip Phase 1 exploration (100-row sample + journal notes) before heavy modeling.

## Key deliverables by layer

| Layer | Location |
|-------|----------|
| Bronze | `ingest/` → `bronze.*` tables |
| Silver | `dbt/models/staging`, `intermediate` |
| Gold | `dbt/models/marts` |
| Ops | `airflow/dags/datasf_daily.py` |
| QC | dbt tests + `mart_freshness__dataset_health` |

## dbt conventions

- `stg_<source>__<entity>` staging
- `int_<entity>__<verb>` intermediate
- `dim_`, `fct_`, `mart_` gold
- Every mart documents **grain** in model YAML description
- Tests: unique/not_null on keys, relationships fact→dim, custom SQL for geo bounds

## Ingest conventions

- Watermarks in `bronze.ingest_watermarks`; update only after successful load
- Log every run to `bronze.ingest_run_log`
- 429 backoff in `soda_client.py`
- Dataset config in `ingest/datasets.yaml` (no magic strings scattered)

## Learning integration

After each session append to `docs/build-journal.md` using template in `docs/LEARNING.md`. For architecture choices, add ADR under `docs/decisions/`.

Map new concepts to owner’s GKA experience (see LEARNING.md table) in journal entries when relevant.

## Career context

Portfolio targets **Data Engineer / Analytics Engineer** roles. README must include architecture diagram, quickstart, and honest design decisions. Resume bullet lives in PROJECT.md.

## Reference docs

- `datasf-warehouse/docs/ARCHITECTURE.md`
- `datasf-warehouse/docs/DATASETS.md`
- `datasf-warehouse/docs/PHASES.md`
- `datasf-warehouse/docs/LEARNING.md`

## When stuck

1. Pull 100 sample rows and inspect columns
2. Write the confusion in build-journal before guessing schema
3. Prefer official dbt/Airflow/Socrata docs over memory

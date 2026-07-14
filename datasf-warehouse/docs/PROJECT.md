# DataSF Civic Analytics Warehouse

Portfolio-grade medallion pipeline on San Francisco open data. Demonstrates ingest, modeling, data quality, and metrics for Data Engineer / Analytics Engineer hiring.

## North star

Daily pipeline from DataSF Socrata APIs into a layered Postgres warehouse with dbt models, automated tests, and a small dashboard for 311 workload and police incident trends by neighborhood.

**One-liner for resume:** Built a daily DataSF analytics warehouse (Airflow, dbt, Postgres) ingesting 311 and police open data with 20+ quality tests, freshness monitoring, and district-level metric marts.

## Status

| Phase | Focus | Status |
|-------|-------|--------|
| 0 | Repo scaffold + docs + 311 explore | **done** |
| 1 | Bronze 311 ingest + watermarks | **done** (smoke-verified; uncapped full load optional) |
| 2 | dbt staging/intermediate for 311 | not started |
| 3 | Police ingest + gold marts | not started |
| 4 | Airflow DAG + freshness + dashboard | not started |

## Scope limits (v1)

- **2 datasets:** 311 + police incidents (no building permits until v1 ships)
- **One orchestrator:** Airflow (not Prefect comparison)
- **One warehouse:** Postgres in Docker (Snowflake stretch later)
- **4 dashboard charts** (see ARCHITECTURE.md)

## Learning goals

This is a learn-by-building project. After each session update `docs/build-journal.md`. Each phase has one primary skill (see PHASES.md). Success = portfolio runs locally AND you can explain tradeoffs without the repo open.

## Owner context

- Geoffrey Kim, UC Berkeley Data Science (May 2026)
- Production pipeline experience at Global Key Advisors (PostgreSQL, validation, multi-source ingest)
- Map new tools (dbt, Airflow) to familiar GKA patterns (see LEARNING.md)

## Key paths

| Doc | Purpose |
|-----|---------|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Stack, repo layout, bronze/silver/gold |
| [DATASETS.md](DATASETS.md) | Socrata IDs, grains, incremental strategy |
| [PHASES.md](PHASES.md) | Phase checklist and deliverables |
| [LEARNING.md](LEARNING.md) | Journal template, ADRs, GKA mapping |
| [build-journal.md](build-journal.md) | Session log |

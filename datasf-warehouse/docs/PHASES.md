# Phases

## Phase 0: Scaffold

- [x] Repo layout matches ARCHITECTURE.md
- [x] Docker Compose boots Postgres (+ Airflow when ready)
- [x] `docs/build-journal.md` started
- [x] Pull 100 rows of 311 via explore script; journal column surprises

**Learn:** Socrata API shape, real column names

## Phase 1: Bronze 311

- [x] `soda_client.py` with pagination + 429 retry
- [x] `load_bronze.py` full + incremental
- [x] `ingest_watermarks` + `ingest_run_log`
- [x] ADR: incremental cursor choice

**Learn:** idempotency, watermarks (maps to GKA idempotent upserts)

**Done when:** You can draw ingest flow on paper without looking

## Phase 2: dbt silver (311)

- [ ] `stg_311__cases`, `int_311__enriched`
- [ ] dbt tests: unique, not_null, geo bounds
- [ ] `docs/data_dictionary.md` started

**Learn:** staging vs source, test placement

**Done when:** You can state grain of each model in one sentence

## Phase 3: Police + gold

- [ ] Police bronze ingest
- [ ] `stg_police__incidents`, dims, facts
- [ ] `mart_311__daily_by_district`, `mart_police__daily_by_district`, `mart_civic__daily_combined`
- [ ] Relationship tests fact → dim

**Learn:** star schema grains, combined marts

## Phase 4: Orchestration + observability

- [ ] `datasf_daily` Airflow DAG
- [ ] `mart_freshness__dataset_health`
- [ ] Streamlit dashboard (4 charts)
- [ ] README quickstart: `docker compose up`, trigger DAG, `dbt build`
- [ ] Chaos test: delete half of bronze, rerun incremental

**Learn:** DAG failure behavior, freshness as product

## Stretch

- PostGIS `ST_Point`
- Building permits third source
- Great Expectations HTML report
- Port same dbt project to Snowflake trial

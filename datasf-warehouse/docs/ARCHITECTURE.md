# Architecture

## Stack (locked for v1)

| Layer | Choice |
|-------|--------|
| Warehouse | PostgreSQL 16 (Docker) |
| Orchestration | Apache Airflow |
| Transform | dbt |
| Ingest | Python (requests, pagination) |
| Dashboard | Streamlit (or Metabase stretch) |
| Local runtime | Docker Compose |

## Data flow

```
Airflow DAG (daily)
  → ingest/load_bronze.py (Socrata SODA API)
  → bronze.* (raw + watermarks + run_log)
  → dbt run (staging → intermediate → marts)
  → dbt test
  → mart_freshness__dataset_health
  → dashboard/
```

## Repo layout

```
datasf-warehouse/
├── README.md
├── docker-compose.yml
├── docs/                    # canonical project docs (read first)
├── airflow/dags/datasf_daily.py
├── ingest/
│   ├── soda_client.py
│   ├── datasets.yaml
│   └── load_bronze.py
├── dbt/
│   ├── dbt_project.yml
│   ├── models/staging/
│   ├── models/intermediate/
│   ├── models/marts/core/
│   ├── models/marts/metrics/
│   └── tests/
├── dashboard/app.py
├── scripts/run_local.sh
└── docs/decisions/          # ADRs
```

## Medallion mapping

| Layer | dbt path | Contents |
|-------|----------|----------|
| Bronze | (Python, not dbt) | Raw API rows, ingest metadata |
| Silver | `staging/`, `intermediate/` | Cleaned, typed, validated |
| Gold | `marts/` | dims, facts, metric marts |

## Gold marts (v1)

| Model | Grain |
|-------|-------|
| `dim_date` | calendar day |
| `dim_district` | supervisor district |
| `dim_311_category` | category + subcategory |
| `fct_311_cases` | one row per case |
| `fct_police_incidents` | one row per incident |
| `mart_311__daily_by_district` | date × district |
| `mart_311__daily_by_category` | date × category |
| `mart_police__daily_by_district` | date × district |
| `mart_civic__daily_combined` | date × district |
| `mart_freshness__dataset_health` | dataset × run |
| `mart_coverage__geo` | district |

## Dashboard (4 charts)

1. 311 opened vs closed (90 days)
2. Top 311 categories (30-day rolling)
3. Police incidents by district
4. Pipeline health (freshness, row counts, test status)

## Ops requirements

- Retries with backoff on Socrata 429
- `max_active_runs=1` on DAG
- Watermark updates only after successful bronze load
- Document incremental vs weekly full reconcile tradeoff in an ADR

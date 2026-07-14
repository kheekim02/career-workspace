# DataSF Civic Analytics Warehouse

Medallion analytics pipeline on San Francisco open data (311 + police incidents).

## Quick links

- [Project overview](docs/PROJECT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Datasets](docs/DATASETS.md)
- [Phases](docs/PHASES.md)
- [Learning journal](docs/LEARNING.md)
- [ADRs](docs/decisions/)

## Cursor agent

| Piece | Path | How to use |
|-------|------|------------|
| **Skill** | `.cursor/skills/datasf-civic-warehouse/` | `@datasf-civic-warehouse` in chat |
| **Subagent** | `.cursor/agents/datasf-civic-warehouse.md` | "Use the datasf-civic-warehouse agent to …" |
| **Rule** | `.cursor/rules/datasf-civic-warehouse.mdc` | Auto-applies when editing `datasf-warehouse/**` |

## Quickstart (Phase 0–1)

```bash
cd datasf-warehouse
cp .env.example .env
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# Postgres (bronze schema init on first boot)
./scripts/run_local.sh
# or: docker compose up -d

# Explore 100 rows of 311 (no DB required)
python ingest/explore_dataset.py --dataset 311 --limit 100

# Smoke bronze load (capped)
python ingest/load_bronze.py --dataset 311 --mode full --max-rows 1000
```

Airflow + dbt + Streamlit arrive in later phases.

## Status

See [docs/PROJECT.md](docs/PROJECT.md).

# Learning mode

## Session journal template

After each work block, append to `docs/build-journal.md`:

```markdown
## YYYY-MM-DD — [phase/topic]

**Built:**
**Confused me:**
**Decision (and what I rejected):**
**Would do differently at work:**
**5-min explain topic for next session:**
```

## ADR template

Save as `docs/decisions/NNN-short-title.md`:

```markdown
# NNN. Title

## Context
## Decision
## Consequences
```

## GKA mapping (what's new vs familiar)

| DataSF | GKA equivalent |
|--------|----------------|
| Bronze watermark | Idempotent upserts, resume after failure |
| dbt staging | Modular schemas (`edgar`, `reference`) |
| dbt tests | Validation queries before dashboards |
| Freshness mart | "Did the daily load run?" |
| Category mapping | Entity resolution, vendor dedup |
| Airflow DAG | cron/systemd orchestration |

## Chaos hour (once per phase)

- Delete half of bronze, rerun incremental
- Break a district name in staging, see which test fails
- Kill Airflow mid-dbt, verify watermark integrity

## Weekly rhythm (~6–8 hrs/week)

| Block | Activity |
|-------|----------|
| Build | One slice (one model, one DAG task, one test suite) |
| Learn | Read official docs + one intentional failure |
| Reflect | Journal + 5-min verbal explain + README update |

## Interview prep from this project

Be able to answer without the repo:

- Why medallion layers exist
- Grain of each mart
- How incremental ingest works and how you'd backfill
- Which tests catch real DataSF messiness
- What you'd change for Snowflake or 10× volume

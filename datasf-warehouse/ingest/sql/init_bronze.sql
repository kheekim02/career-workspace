-- Bronze schema + ingest control tables (Postgres init)
CREATE SCHEMA IF NOT EXISTS bronze;

CREATE TABLE IF NOT EXISTS bronze.ingest_watermarks (
    dataset_key       TEXT PRIMARY KEY,
    cursor_column     TEXT NOT NULL,
    cursor_value      TIMESTAMPTZ,
    last_success_at   TIMESTAMPTZ,
    rows_loaded_total BIGINT NOT NULL DEFAULT 0,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bronze.ingest_run_log (
    run_id         UUID PRIMARY KEY,
    dataset_key    TEXT NOT NULL,
    mode           TEXT NOT NULL CHECK (mode IN ('full', 'incremental', 'explore')),
    status         TEXT NOT NULL CHECK (status IN ('running', 'success', 'failed')),
    started_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at    TIMESTAMPTZ,
    rows_fetched   BIGINT NOT NULL DEFAULT 0,
    rows_upserted  BIGINT NOT NULL DEFAULT 0,
    cursor_before  TIMESTAMPTZ,
    cursor_after   TIMESTAMPTZ,
    error_message  TEXT
);

CREATE TABLE IF NOT EXISTS bronze.socrata_311_cases (
    service_request_id TEXT PRIMARY KEY,
    payload            JSONB NOT NULL,
    ingested_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    source_updated_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_socrata_311_source_updated
    ON bronze.socrata_311_cases (source_updated_at);

CREATE TABLE IF NOT EXISTS bronze.socrata_police_incidents (
    incident_id        TEXT PRIMARY KEY,
    payload            JSONB NOT NULL,
    ingested_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    source_updated_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_socrata_police_source_updated
    ON bronze.socrata_police_incidents (source_updated_at);

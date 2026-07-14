# 001. Incremental cursor for 311 bronze

## Context

311 Cases (`vw6y-z8j6`) exposes several timestamps: `requested_datetime` (open time),
`closed_date`, `updated_datetime`, and platform metadata `data_as_of` / `data_loaded_at`.
Daily bronze loads need a cursor that picks up both new cases and updates to existing ones
(status changes, late closes) without re-pulling the full history every night.

## Decision

Use **`updated_datetime`** as the incremental watermark for `bronze.socrata_311_cases`.

Rejected alternatives:

| Candidate | Why rejected |
|-----------|----------------|
| `requested_datetime` | Misses updates to existing case_ids after open |
| `closed_date` | Null for open cases; misses non-close field changes |
| `data_loaded_at` / `data_as_of` | Platform/sync metadata, not case lifecycle |

Watermark updates in `bronze.ingest_watermarks` only after a successful load. Rows upsert
on `service_request_id` so same-second retries and overlaps are idempotent.

Stretch: periodic full reconcile (weekly) to catch rare deletes/backfills the cursor misses.

## Consequences

- Incremental `$where=updated_datetime > '{watermark}'` matches reopen/close churn.
- Cases with identical `updated_datetime` at the watermark boundary need `>` plus upsert
  idempotency (safe duplicate fetch on retry).
- Staging should still prefer `requested_datetime` / `closed_date` for analytic durations.

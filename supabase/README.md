# CosLounge database setup

For a new Supabase project, initialize the base tables with `schema.sql`. On both new projects and existing installations with that schema, apply the following migrations in order before serving the updated web app.

1. `audit-team.sql` adds the listing fields, owner access during pauses and transactional listing writes.
2. `audit-chat.sql` adds conversation ordering and transactional applications.
3. `audit-profiles.sql` limits incomplete profiles to their owner and validates new applications against their targets.

Apply the three files together in one transaction and refresh the PostgREST schema cache after commit. All three patches may be reapplied. For existing installations, keep the current base schema and data. Retain the patches when rolling back the web app.

On an isolated local test database only, run `tests/audit-transactions.sql` using psql as the database owner from the repository root. The test switches roles, creates synthetic identities and rolls back its writes. The browser and API regression tests use `npm test` on Node 24.

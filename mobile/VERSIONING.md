# Pluto Versioning, Migrations & Rollbacks

## Where Versions Live
1. **App Binary Version:** `app.json` (`expo.version`) & `src/db/versionRegistry.ts` (`APP_VERSION`)
2. **SQLite Schema Version:** `src/db/schema.ts` (`SCHEMA_VERSION`)
3. **Version History & Rollback Notes:** `src/db/versionRegistry.ts` (`VERSION_HISTORY`)
4. **On-Device Migration Log:** `schema_migrations` table in `pluto.db` (inspect via `getVersionStatus()` in `src/db/client.ts`)

## Adding a New Version & Migration (3 Steps)
1. **Bump version:** Increment `SCHEMA_VERSION` in `src/db/schema.ts` and update `expo.version` in `app.json` + `APP_VERSION` in `src/db/versionRegistry.ts`.
2. **Document it:** Append a `VersionRecord` entry to `VERSION_HISTORY` in `src/db/versionRegistry.ts` (including `breaking` and `rollbackNotes`).
3. **Write the migration:** Add `if (currentVersion > 0 && currentVersion < N)` in `migrate()` inside `src/db/client.ts` (use `CREATE TABLE IF NOT EXISTS` / `PRAGMA table_info` checks so migrations are idempotent).

## Automatic Pre-Migration Snapshots & Rollbacks
- Before any schema upgrade runs on an existing database, `client.ts` automatically runs `VACUUM INTO` to save a point-in-time snapshot:
  `pluto-pre-v<next>-from-v<prev>-<timestamp>.db` inside `SQLite.defaultDatabaseDirectory`.
- Call `createManualSnapshot('label')` before risky operations, or `getVersionStatus()` to inspect `appliedMigrations` and `history`.
- To roll back an app release:
  1. Check `VERSION_HISTORY[v].breaking` and `rollbackNotes`.
  2. For non-breaking additive releases (`breaking: false`), downgrading the APK works directly.
  3. For breaking releases (`breaking: true`), restore the pre-migration `.db` snapshot or export/re-import a portable backup.

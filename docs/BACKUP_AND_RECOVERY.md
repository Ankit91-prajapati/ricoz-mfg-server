# Database Backup & Recovery Guide

This repository uses standalone TypeScript scripts (`scripts/backup-db.ts` and `scripts/restore-db.ts`) to export and restore all MongoDB collections in Extended JSON (EJSON) canonical format, preserving `ObjectId`, `Date`, and other BSON types without modifying the runtime server.

## Prerequisites

- `MONGODB_URI` configured in your environment (or `.env` loaded automatically via `dotenv/config`).
- Optional: `BACKUP_RETENTION_DAYS` (defaults to `14` days).

## 1. Manual Backup

Run a full database backup:

```bash
npm run db:backup
```

What this does:
- Connects to MongoDB via Mongoose using `MONGODB_URI`.
- Exports every non-system collection to `backups/YYYY-MM-DD_HH-mm-ss/<collection>.json` using canonical EJSON.
- Writes `backups/YYYY-MM-DD_HH-mm-ss/manifest.json` containing the timestamp, database name, per-collection document counts, and total document count.
- Automatically deletes backup folders older than `BACKUP_RETENTION_DAYS` (default: 14 days).

## 2. Restoring from a Backup

Restoring requires the `--confirm` safety flag. Without `--confirm`, the script refuses to run.

### Safe Upsert Mode (Default)

Upserts documents by `_id` into existing collections without wiping newer records:

```bash
npm run db:restore -- backups/2026-12-25_20-00-00 --confirm
```

### Clean Replace Mode (`--drop`)

Clears existing documents in each collection listed in `manifest.json` before inserting the backup data:

```bash
npm run db:restore -- backups/2026-12-25_20-00-00 --confirm --drop
```

What this does:
- Reads `manifest.json` and verifies all expected collection `.json` files exist before connecting to the database.
- Restores each collection and logs restored document counts compared against `manifest.json`.

## 3. Verifying Backup Integrity

1. Check `manifest.json` inside the backup folder (`backups/<timestamp>/manifest.json`) for expected `totalCollections` and `totalDocuments`.
2. Confirm every collection listed in `manifest.json` has a matching `<collection>.json` file in the same folder.
3. During restore, check the console output for `[MATCH]` next to every collection.
4. For periodic disaster-recovery drills, restore into a staging/test `MONGODB_URI` with `--confirm --drop` and verify application health.

## 4. Scheduling Automated Daily Backups

### Linux / macOS (`cron`)

Run daily at 02:00 AM server time:

```cron
0 2 * * * cd /path/to/ricoz-mfg-server && npm run db:backup >> /var/log/ricoz-db-backup.log 2>&1
```

### GitHub Actions (Scheduled Workflow)

Create `.github/workflows/db-backup.yml` (configure `MONGODB_URI` as a repository secret):

```yaml
name: Daily MongoDB Backup

on:
  schedule:
    - cron: "0 20 * * *" # 20:00 UTC daily
  workflow_dispatch:

jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run db:backup
        env:
          MONGODB_URI: ${{ secrets.MONGODB_URI }}
          BACKUP_RETENTION_DAYS: "14"
      - uses: actions/upload-artifact@v4
        with:
          name: mongodb-backup-${{ github.run_number }}
          path: backups/
          retention-days: 14
```

import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";

const { EJSON } = mongoose.mongo.BSON;

interface CollectionManifestEntry {
  file: string;
  count: number;
}

interface BackupManifest {
  timestamp: string;
  backupName: string;
  database: string;
  format: string;
  totalCollections: number;
  totalDocuments: number;
  collections: Record<string, CollectionManifestEntry>;
}

function formatMongoUri(uri: string): string {
  try {
    const parsed = new URL(uri);
    if (!parsed.pathname || parsed.pathname === "/") {
      parsed.pathname = "/ricoz";
      return parsed.toString();
    }
    return uri;
  } catch {
    if (!uri.includes("/ricoz")) {
      const questionIdx = uri.indexOf("?");
      if (questionIdx !== -1) {
        return `${uri.substring(0, questionIdx)}/ricoz${uri.substring(questionIdx)}`;
      }
      return `${uri.replace(/\/+$/, "")}/ricoz`;
    }
    return uri;
  }
}

function formatTimestampFolder(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_` +
    `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`
  );
}

function parseFolderTimestamp(folderName: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})$/.exec(folderName);
  if (!match) return null;
  const [, y, m, d, hh, mm, ss] = match;
  const parsed = new Date(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(hh),
    Number(mm),
    Number(ss)
  );
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function cleanupOldBackups(backupsRoot: string, retentionDays: number): Promise<void> {
  const cutoffMs = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  const entries = await fs.readdir(backupsRoot, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const folderPath = path.join(backupsRoot, entry.name);
    const parsedDate = parseFolderTimestamp(entry.name);
    const folderTimeMs = parsedDate
      ? parsedDate.getTime()
      : (await fs.stat(folderPath)).mtimeMs;

    if (folderTimeMs < cutoffMs) {
      await fs.rm(folderPath, { recursive: true, force: true });
      console.log(`[Retention] Removed expired backup: ${entry.name}`);
    }
  }
}

async function runBackup(): Promise<void> {
  const rawUri = process.env.MONGODB_URI;
  if (!rawUri) {
    throw new Error("MONGODB_URI is not set in the environment.");
  }

  const retentionEnv = Number(process.env.BACKUP_RETENTION_DAYS ?? "14");
  const retentionDays = Number.isFinite(retentionEnv) && retentionEnv > 0 ? retentionEnv : 14;

  const dbUri = formatMongoUri(rawUri);
  await mongoose.connect(dbUri, { serverSelectionTimeoutMS: 10000 });

  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB connection established without a database handle.");
  }

  const now = new Date();
  const backupName = formatTimestampFolder(now);
  const backupsRoot = path.resolve(process.cwd(), "backups");
  const backupDir = path.join(backupsRoot, backupName);

  await fs.mkdir(backupDir, { recursive: true });

  const collectionInfos = await db.listCollections({}, { nameOnly: true }).toArray();
  const collectionNames = collectionInfos
    .map((c) => c.name)
    .filter((name) => !name.startsWith("system."))
    .sort();

  const manifestCollections: Record<string, CollectionManifestEntry> = {};
  let totalDocuments = 0;

  for (const name of collectionNames) {
    const docs = await db.collection(name).find({}).toArray();
    const fileName = `${name}.json`;
    const filePath = path.join(backupDir, fileName);

    const serialized = EJSON.stringify(docs, { relaxed: false }, 2);
    await fs.writeFile(filePath, serialized, "utf8");

    manifestCollections[name] = {
      file: fileName,
      count: docs.length,
    };
    totalDocuments += docs.length;
    console.log(`[Backup] ${name}: ${docs.length} document(s)`);
  }

  const manifest: BackupManifest = {
    timestamp: now.toISOString(),
    backupName,
    database: db.databaseName,
    format: "ejson-canonical",
    totalCollections: collectionNames.length,
    totalDocuments,
    collections: manifestCollections,
  };

  await fs.writeFile(
    path.join(backupDir, "manifest.json"),
    JSON.stringify(manifest, null, 2),
    "utf8"
  );

  await cleanupOldBackups(backupsRoot, retentionDays);

  console.log(
    `[Backup Complete] ${collectionNames.length} collection(s), ${totalDocuments} document(s) -> backups/${backupName}`
  );
}

runBackup()
  .then(async () => {
    await mongoose.disconnect().catch(() => {});
    process.exit(0);
  })
  .catch(async (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Backup Failed] ${message}`);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });

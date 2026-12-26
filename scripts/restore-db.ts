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

function parseArgs(argv: string[]) {
  const flags = new Set(argv.filter((arg) => arg.startsWith("--")));
  const positional = argv.filter((arg) => !arg.startsWith("--"));

  return {
    backupArg: positional[0],
    confirm: flags.has("--confirm"),
    drop: flags.has("--drop"),
  };
}

async function runRestore(): Promise<void> {
  const { backupArg, confirm, drop } = parseArgs(process.argv.slice(2));

  if (!backupArg) {
    throw new Error(
      "Backup folder path is required. Usage: npm run db:restore -- <backup-folder> --confirm [--drop]"
    );
  }

  if (!confirm) {
    throw new Error(
      "Safety guard: --confirm flag is required to restore the database. Re-run with --confirm."
    );
  }

  const rawUri = process.env.MONGODB_URI;
  if (!rawUri) {
    throw new Error("MONGODB_URI is not set in the environment.");
  }

  const backupDir = path.resolve(process.cwd(), backupArg);
  const manifestPath = path.join(backupDir, "manifest.json");

  let manifestRaw: string;
  try {
    manifestRaw = await fs.readFile(manifestPath, "utf8");
  } catch {
    throw new Error(`Could not read manifest.json at ${manifestPath}`);
  }

  const manifest = JSON.parse(manifestRaw) as BackupManifest;
  if (!manifest.collections || typeof manifest.collections !== "object") {
    throw new Error("Invalid manifest.json: missing collections map.");
  }

  const collectionEntries = Object.entries(manifest.collections);

  // Validate all expected collection files exist before touching the database
  for (const [name, entry] of collectionEntries) {
    const filePath = path.join(backupDir, entry.file);
    try {
      await fs.access(filePath);
    } catch {
      throw new Error(`Missing backup file for collection "${name}": ${filePath}`);
    }
  }

  const dbUri = formatMongoUri(rawUri);
  await mongoose.connect(dbUri, { serverSelectionTimeoutMS: 10000 });

  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB connection established without a database handle.");
  }

  console.log(
    `[Restore Start] Database: ${db.databaseName} | Backup: ${manifest.backupName} | Mode: ${drop ? "DROP & INSERT" : "UPSERT"}`
  );

  let totalRestored = 0;
  let mismatchCount = 0;

  for (const [name, entry] of collectionEntries) {
    const filePath = path.join(backupDir, entry.file);
    const rawContent = await fs.readFile(filePath, "utf8");
    const parsed = EJSON.parse(rawContent) as Record<string, unknown>[];

    if (!Array.isArray(parsed)) {
      throw new Error(`Invalid backup data in ${entry.file}: expected JSON array.`);
    }

    const collection = db.collection(name);

    if (drop) {
      await collection.deleteMany({});
      if (parsed.length > 0) {
        await collection.insertMany(parsed, { ordered: false });
      }
    } else if (parsed.length > 0) {
      const withId = parsed.filter((doc) => doc._id !== undefined);
      const withoutId = parsed.filter((doc) => doc._id === undefined);

      if (withId.length > 0) {
        const ops = withId.map((doc) => ({
          replaceOne: {
            filter: { _id: doc._id as mongoose.mongo.BSON.ObjectId },
            replacement: doc,
            upsert: true,
          },
        }));
        await collection.bulkWrite(ops, { ordered: false });
      }

      if (withoutId.length > 0) {
        await collection.insertMany(withoutId, { ordered: false });
      }
    }

    const restoredCount = parsed.length;
    totalRestored += restoredCount;

    const status = restoredCount === entry.count ? "MATCH" : `MISMATCH (expected ${entry.count})`;
    if (restoredCount !== entry.count) {
      mismatchCount += 1;
    }

    console.log(`[Restore] ${name}: ${restoredCount} document(s) [${status}]`);
  }

  console.log(
    `[Restore Complete] ${collectionEntries.length} collection(s), ${totalRestored}/${manifest.totalDocuments} document(s) processed` +
      (mismatchCount > 0 ? ` (${mismatchCount} count mismatch warning(s))` : " (all counts matched manifest)")
  );
}

runRestore()
  .then(async () => {
    await mongoose.disconnect().catch(() => {});
    process.exit(0);
  })
  .catch(async (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Restore Failed] ${message}`);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });

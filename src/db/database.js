import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { METRIC_DEFINITIONS, PLATFORM_CAPABILITIES } from '../config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

export function openDatabase(dbPath = process.env.DATABASE_PATH || ':memory:') {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(path.resolve(dbPath));
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schema);
  seedCanonicalTables(db);
  return db;
}

function seedCanonicalTables(db) {
  const upsertMetric = db.prepare(`
    INSERT INTO metric_definitions
      (metric_key, display_name, unit, description, aggregation, is_derived, platform_notes, introduced_version)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(metric_key) DO UPDATE SET
      display_name = excluded.display_name,
      unit = excluded.unit,
      description = excluded.description,
      aggregation = excluded.aggregation,
      is_derived = excluded.is_derived,
      platform_notes = excluded.platform_notes,
      introduced_version = excluded.introduced_version
  `);

  for (const m of METRIC_DEFINITIONS) {
    upsertMetric.run(
      m.metric_key,
      m.display_name,
      m.unit,
      m.description,
      m.aggregation,
      m.is_derived,
      m.platform_notes,
      m.introduced_version,
    );
  }

  const insertPack = db.prepare(`
    INSERT OR IGNORE INTO integration_pack_states (platform, enabled, adapter_mode, compliance_verified, notes)
    VALUES (?, 0, 'contract_mock', 0, ?)
  `);
  for (const cap of Object.values(PLATFORM_CAPABILITIES)) {
    insertPack.run(cap.platform, cap.compliance_notes);
  }
}

const txDepth = new WeakMap();

export function withTransaction(db, fn) {
  const depth = txDepth.get(db) || 0;
  if (depth === 0) {
    db.exec('BEGIN IMMEDIATE');
    txDepth.set(db, 1);
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch { /* ignore rollback errors */ }
      throw err;
    } finally {
      txDepth.set(db, 0);
    }
  }

  const sp = `sp_${depth}`;
  db.exec(`SAVEPOINT ${sp}`);
  txDepth.set(db, depth + 1);
  try {
    const result = fn();
    db.exec(`RELEASE SAVEPOINT ${sp}`);
    return result;
  } catch (err) {
    try {
      db.exec(`ROLLBACK TO SAVEPOINT ${sp}`);
      db.exec(`RELEASE SAVEPOINT ${sp}`);
    } catch { /* ignore rollback errors */ }
    throw err;
  } finally {
    txDepth.set(db, depth);
  }
}

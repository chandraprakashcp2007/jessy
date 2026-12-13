// Durable storage for the API's collections.
//
// The services were written around in-memory Maps. PersistentMap keeps that API (get, set,
// delete, values, …) so the business logic is unchanged, and writes every change through
// to Postgres:
//
//   DATABASE_URL set  → a real Postgres server (pg). Use this in production.
//   otherwise         → PGlite: the Postgres engine compiled to WASM, stored on disk under
//                       DATA_DIR/pglite. Same SQL, no database install. Suitable for local
//                       development and a single-instance host with a persistent disk.
//
// One table holds every collection as JSON documents:
//   spized_documents(collection, id, data jsonb, updated_at)
//
// Maps are hydrated before the HTTP server starts (main.ts → hydrateAll). Writes are queued
// in order and flushed on shutdown. Code that mutates a stored object in place must call
// map.touch(id) so the change is persisted.
//
// Consistency note: the in-memory copy is authoritative for its process. Run ONE API
// instance per database, or move hot paths to direct queries before scaling out.

import { closeSync, mkdirSync, openSync, readFileSync, unlinkSync, writeSync } from "fs";
import { join } from "path";

type Row = { id: string; data: unknown };

interface Backend {
  readonly kind: "postgres" | "pglite";
  init(): Promise<void>;
  load(collection: string): Promise<Row[]>;
  put(collection: string, id: string, json: string): Promise<void>;
  remove(collection: string, id: string): Promise<void>;
  close(): Promise<void>;
}

const DDL = `
CREATE TABLE IF NOT EXISTS spized_documents (
  collection text NOT NULL,
  id text NOT NULL,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (collection, id)
)`;
const UPSERT = `
INSERT INTO spized_documents (collection, id, data, updated_at) VALUES ($1, $2, $3::jsonb, now())
ON CONFLICT (collection, id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
const DELETE = `DELETE FROM spized_documents WHERE collection = $1 AND id = $2`;
const SELECT = `SELECT id, data FROM spized_documents WHERE collection = $1`;

class PostgresBackend implements Backend {
  readonly kind = "postgres" as const;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private pool: any;
  constructor(private readonly url: string) {}
  async init() {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Pool } = require("pg");
    const needsSsl = /sslmode=(require|verify-full|verify-ca)/.test(this.url) || process.env["PGSSL"] === "true";
    this.pool = new Pool({
      connectionString: this.url,
      max: 5,
      ssl: needsSsl ? { rejectUnauthorized: process.env["PGSSL_REJECT_UNAUTHORIZED"] !== "false" } : undefined,
    });
    await this.pool.query(DDL);
  }
  async load(collection: string) {
    const result = await this.pool.query(SELECT, [collection]);
    return result.rows as Row[];
  }
  async put(collection: string, id: string, json: string) {
    await this.pool.query(UPSERT, [collection, id, json]);
  }
  async remove(collection: string, id: string) {
    await this.pool.query(DELETE, [collection, id]);
  }
  async close() {
    await this.pool?.end();
  }
}

class PgliteBackend implements Backend {
  readonly kind = "pglite" as const;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private db: any;
  private lockPath: string;
  constructor(private readonly dir: string) {
    this.lockPath = `${dir}.lock`;
  }
  async init() {
    mkdirSync(this.dir, { recursive: true });
    // PGlite is a single-process database. Two processes opening the same directory
    // write over each other's WAL and can leave it unable to start. Refuse instead.
    acquireLock(this.lockPath, this.dir);
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { PGlite } = require("@electric-sql/pglite");
      this.db = new PGlite(this.dir);
      await this.db.waitReady;
      await this.db.exec(DDL);
    } catch (error) {
      releaseLock(this.lockPath);
      throw new Error(
        `Could not open the PGlite database at ${this.dir}: ${(error as Error).message}. ` +
          "The directory has not been changed or replaced. Back it up before attempting any repair; " +
          "do not delete it to make the API start.",
      );
    }
  }
  async load(collection: string) {
    const result = await this.db.query(SELECT, [collection]);
    return result.rows as Row[];
  }
  async put(collection: string, id: string, json: string) {
    await this.db.query(UPSERT, [collection, id, json]);
  }
  async remove(collection: string, id: string) {
    await this.db.query(DELETE, [collection, id]);
  }
  async close() {
    await this.db?.close();
    this.db = null;
    releaseLock(this.lockPath);
  }
}

function processAlive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

const heldLocks = new Set<string>();

function acquireLock(lockPath: string, dir: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = openSync(lockPath, "wx");
      writeSync(fd, String(process.pid));
      closeSync(fd);
      heldLocks.add(lockPath);
      return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const owner = Number.parseInt(readFileSync(lockPath, "utf8").trim(), 10);
      if (Number.isInteger(owner) && owner !== process.pid && processAlive(owner)) {
        throw new Error(
          `The database at ${dir} is already open in another API process (pid ${owner}). ` +
            "Stop that process before starting another one; PGlite cannot be shared between processes.",
        );
      }
      // The process that held the lock has exited: the lock is stale.
      unlinkSync(lockPath);
    }
  }
  throw new Error(`Could not take the database lock ${lockPath}.`);
}

function releaseLock(lockPath: string) {
  if (!heldLocks.delete(lockPath)) return;
  try {
    unlinkSync(lockPath);
  } catch {
    /* already gone */
  }
}

process.on("exit", () => {
  for (const lockPath of heldLocks) {
    try {
      unlinkSync(lockPath);
    } catch {
      /* already gone */
    }
  }
});

// --- JSON that keeps Sets, Maps and Dates ----------------------------------------------

function replacer(this: unknown, _key: string, value: unknown) {
  if (value instanceof Set) return { __set: Array.from(value) };
  if (value instanceof Map) return { __map: Array.from(value.entries()) };
  return value;
}
function reviveDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reviveDeep);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record["__set"]) && Object.keys(record).length === 1) return new Set(record["__set"].map(reviveDeep));
    if (Array.isArray(record["__map"]) && Object.keys(record).length === 1) {
      return new Map((record["__map"] as Array<[unknown, unknown]>).map(([k, v]) => [k, reviveDeep(v)]));
    }
    for (const key of Object.keys(record)) record[key] = reviveDeep(record[key]);
  }
  return value;
}

// --- Registry ---------------------------------------------------------------------------

const registry: PersistentMap<unknown>[] = [];
let backend: Backend | null = null;
let queue: Promise<void> = Promise.resolve();
let failures = 0;

function enqueue(task: () => Promise<void>) {
  queue = queue.then(task).catch((error) => {
    failures++;
    console.error("[persistence] write failed:", error instanceof Error ? error.message : error);
  });
}

export class PersistentMap<V> {
  private readonly data = new Map<string, V>();
  private hydrated = false;

  constructor(readonly collection: string) {
    registry.push(this as PersistentMap<unknown>);
  }

  get size() {
    return this.data.size;
  }
  get(id: string) {
    return this.data.get(id);
  }
  has(id: string) {
    return this.data.has(id);
  }
  keys() {
    return this.data.keys();
  }
  values() {
    return this.data.values();
  }
  entries() {
    return this.data.entries();
  }
  forEach(fn: (value: V, key: string) => void) {
    this.data.forEach(fn);
  }
  [Symbol.iterator]() {
    return this.data[Symbol.iterator]();
  }

  set(id: string, value: V) {
    this.data.set(id, value);
    this.write(id);
    return this;
  }

  /** Persist an object that was changed in place. */
  touch(id: string) {
    if (this.data.has(id)) this.write(id);
  }

  delete(id: string) {
    const existed = this.data.delete(id);
    if (existed && this.hydrated && backend) {
      const store = backend;
      enqueue(() => store.remove(this.collection, id));
    }
    return existed;
  }

  clear() {
    for (const id of Array.from(this.data.keys())) this.delete(id);
  }

  private write(id: string) {
    // Before hydration (constructor-time seeds) nothing is written; hydrate() persists
    // whatever the database did not already have.
    if (!this.hydrated || !backend) return;
    const store = backend;
    const collection = this.collection;
    // Serialise now, so later in-place edits cannot change what this write stores.
    const json = JSON.stringify(this.data.get(id), replacer);
    enqueue(() => store.put(collection, id, json));
  }

  /** @internal */
  async hydrate(store: Backend) {
    const rows = await store.load(this.collection);
    const stored = new Set<string>();
    for (const row of rows) {
      const data = typeof row.data === "string" ? JSON.parse(row.data) : row.data;
      this.data.set(row.id, reviveDeep(data) as V);
      stored.add(row.id);
    }
    this.hydrated = true;
    for (const id of this.data.keys()) if (!stored.has(id)) this.write(id);
  }
}

/** Opens the database and loads every collection. Call before the server listens. */
export async function hydrateAll(): Promise<{ backend: string; collections: number; documents: number }> {
  const url = process.env["DATABASE_URL"];
  if (url && /^postgres(ql)?:\/\//.test(url)) {
    backend = new PostgresBackend(url);
  } else {
    const dir = join(process.env["DATA_DIR"] || join(process.cwd(), ".data"), "pglite");
    backend = new PgliteBackend(dir);
  }
  await backend.init();
  let documents = 0;
  for (const map of registry) {
    await map.hydrate(backend);
    documents += map.size;
  }
  await queue;
  return { backend: backend.kind, collections: registry.length, documents };
}

/** Waits for every queued write. Used on shutdown and by tests. */
export async function flushWrites() {
  await queue;
}

export async function closeStore() {
  await queue;
  await backend?.close();
  backend = null;
}

export function persistenceHealth() {
  return { backend: backend?.kind ?? "not-initialised", collections: registry.length, writeFailures: failures };
}

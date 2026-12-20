import fs from "fs";
import path from "path";
import { DatabaseSync } from "node:sqlite";
import { Pool } from "pg";
import { hashPassword } from "./password";

type SqlValue = string | number | null;

export type QueryResult<T> = T[];

const DEMO_PASSWORD = "folio-demo";

const SEED_USERS = [
  { id: "user_avery", email: "avery.chen@ajaia.test", name: "Avery Chen" },
  { id: "user_jordan", email: "jordan.lee@ajaia.test", name: "Jordan Lee" },
  { id: "user_sam", email: "sam.rivera@ajaia.test", name: "Sam Rivera" },
];

let sqlite: DatabaseSync | null = null;
let pool: Pool | null = null;
let ready: Promise<void> | null = null;

function usePostgres(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function sqlitePath(): string {
  if (process.env.FOLIO_DB_PATH) return process.env.FOLIO_DB_PATH;
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, "folio.db");
}

function toPostgresSql(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
}

async function exec(sql: string): Promise<void> {
  if (usePostgres()) {
    await pool!.query(sql);
    return;
  }
  sqlite!.exec(sql);
}

async function runQuery<T extends Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = [],
): Promise<QueryResult<T>> {
  if (usePostgres()) {
    const result = await pool!.query(toPostgresSql(sql), params);
    return result.rows as T[];
  }
  const statement = sqlite!.prepare(sql);
  if (/^\s*select/i.test(sql)) {
    return statement.all(...params) as T[];
  }
  statement.run(...params);
  return [];
}

export async function query<T extends Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = [],
): Promise<QueryResult<T>> {
  await initDb();
  return runQuery<T>(sql, params);
}

export async function queryOne<T extends Record<string, unknown>>(
  sql: string,
  params: SqlValue[] = [],
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

async function createSchema(): Promise<void> {
  await exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL
    );
  `);
  await exec(`
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT NOT NULL
    );
  `);
  await exec(`
    CREATE TABLE IF NOT EXISTS shares (
      document_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (document_id, user_id)
    );
  `);
}

async function seedIfEmpty(): Promise<void> {
  const existing = await runQuery<{ count: number | string }>(
    "SELECT COUNT(*) as count FROM users",
  );
  if (Number(existing[0]?.count ?? 0) > 0) return;

  const passwordHash = hashPassword(DEMO_PASSWORD);
  for (const user of SEED_USERS) {
    await runQuery(
      "INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)",
      [user.id, user.email, user.name, passwordHash],
    );
  }

  const now = new Date().toISOString();
  await runQuery(
    `INSERT INTO documents (id, title, content, owner_id, created_at, updated_at, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      "doc_planning",
      "Q1 planning notes",
      "<h1>Q1 planning notes</h1><p>Focus areas for the internal tools squad:</p><ul><li>Faster document handoff</li><li>Clearer ownership</li><li>Lightweight sharing</li></ul><p>Avery owns this draft. Jordan can edit.</p>",
      "user_avery",
      now,
      now,
      "user_avery",
    ],
  );
  await runQuery(
    `INSERT INTO documents (id, title, content, owner_id, created_at, updated_at, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      "doc_critique",
      "Editor critique",
      "<h2>Editor critique</h2><p>The writing surface should feel calm and stay out of the way.</p><ol><li>Keep formatting controls visible</li><li>Autosave without interrupting typing</li><li>Show who a document is shared with</li></ol>",
      "user_jordan",
      now,
      now,
      "user_jordan",
    ],
  );
  await runQuery(
    "INSERT INTO shares (document_id, user_id, role, created_at) VALUES (?, ?, ?, ?)",
    ["doc_planning", "user_jordan", "editor", now],
  );
  await runQuery(
    "INSERT INTO shares (document_id, user_id, role, created_at) VALUES (?, ?, ?, ?)",
    ["doc_critique", "user_avery", "viewer", now],
  );
}

export async function initDb(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      if (usePostgres()) {
        pool = new Pool({
          connectionString: process.env.DATABASE_URL,
          ssl: process.env.DATABASE_URL?.includes("localhost")
            ? undefined
            : { rejectUnauthorized: false },
        });
      } else {
        sqlite = new DatabaseSync(sqlitePath());
        sqlite.exec("PRAGMA journal_mode = WAL");
        sqlite.exec("PRAGMA foreign_keys = ON");
      }
      await createSchema();
      await seedIfEmpty();
    })();
  }
  await ready;
}

export async function resetDbForTests(): Promise<void> {
  if (usePostgres()) {
    throw new Error("Tests should use SQLite, not Postgres.");
  }
  if (sqlite) {
    sqlite.close();
    sqlite = null;
  }
  ready = null;
  const dbPath = sqlitePath();
  for (const suffix of ["", "-wal", "-shm"]) {
    const file = `${dbPath}${suffix}`;
    if (fs.existsSync(/* turbopackIgnore: true */ file)) {
      fs.unlinkSync(/* turbopackIgnore: true */ file);
    }
  }
  await initDb();
}

export const DEMO_ACCOUNTS = SEED_USERS.map((user) => ({
  ...user,
  password: DEMO_PASSWORD,
}));

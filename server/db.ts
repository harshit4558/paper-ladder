import { createRequire } from 'node:module'
import type { DatabaseSync } from 'node:sqlite'
const sqlite = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite') // bundlers trip over this newer built-in

export function openDb(file: string): DatabaseSync {
  const db = new sqlite.DatabaseSync(file)
  db.exec(`
    PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;
    CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, pass TEXT NOT NULL, recovery TEXT NOT NULL, admin INTEGER NOT NULL DEFAULT 0, made INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, ends INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS books (owner INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, id TEXT NOT NULL, body TEXT NOT NULL, link TEXT UNIQUE, reviewed INTEGER NOT NULL DEFAULT 0, made INTEGER NOT NULL, PRIMARY KEY (owner, id));
    CREATE TABLE IF NOT EXISTS progress (user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, book TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY (user, book));
    CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, user INTEGER REFERENCES users ON DELETE SET NULL, kind TEXT NOT NULL, book TEXT, concept TEXT, status TEXT NOT NULL, step INTEGER NOT NULL DEFAULT 0, found TEXT NOT NULL DEFAULT '[]', part TEXT NOT NULL DEFAULT '', cap REAL NOT NULL, spent REAL NOT NULL DEFAULT 0, error TEXT, made INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS jobs_made ON jobs (made);`)
  // Work that was running when the server stopped is lost. Its bill is unknown, so count the most it could have cost.
  db.prepare("UPDATE jobs SET status = 'failed', spent = cap, error = 'The server restarted while this was running. Try again.' WHERE status = 'running'").run()
  db.prepare("UPDATE jobs SET status = 'failed', error = 'The server restarted before this began. Try again.' WHERE status = 'queued'").run()
  return db
}

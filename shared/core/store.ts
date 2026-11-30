import { DatabaseSync } from "node:sqlite";
import type { ListQuery, Note, NoteInput } from "./schema";

/** Storage behind the app. Implement this interface to use another database. */
export interface NotesStore {
  add(input: NoteInput): Note;
  list(query: ListQuery): { notes: Note[]; next: number | null };
}

type Row = { id: number; title: string; body: string; created_at: string };
const toNote = (r: Row): Note => ({ id: r.id, title: r.title, body: r.body, createdAt: r.created_at });

/** A NotesStore on Node's built-in SQLite (node:sqlite), so nothing native is installed. */
export function createSqliteStore(path: string): NotesStore {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`);
  const insert = db.prepare("INSERT INTO notes (title, body, created_at) VALUES (?, ?, ?) RETURNING *");
  const first = db.prepare("SELECT * FROM notes ORDER BY id DESC LIMIT ?");
  const after = db.prepare("SELECT * FROM notes WHERE id < ? ORDER BY id DESC LIMIT ?");
  return {
    add(input) {
      return toNote(insert.get(input.title, input.body, new Date().toISOString()) as Row);
    },
    list({ limit, cursor }) {
      // One extra row tells whether there is a next page.
      const rows = (cursor === undefined ? first.all(limit + 1) : after.all(cursor, limit + 1)) as Row[];
      const notes = rows.slice(0, limit).map(toNote);
      const last = notes.at(-1);
      return { notes, next: rows.length > limit && last ? last.id : null };
    },
  };
}

import { loadConfig } from "./config";
import { createSqliteStore, type NotesStore } from "./store";

// One store per server process, kept across hot reloads in development.
const holder = globalThis as unknown as { __notesStore?: NotesStore };

export function getStore(): NotesStore {
  holder.__notesStore ??= createSqliteStore(loadConfig().DATABASE_PATH);
  return holder.__notesStore;
}

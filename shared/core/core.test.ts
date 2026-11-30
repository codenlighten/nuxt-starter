import { describe, expect, it } from "vitest";
import { createNote, createNoteFromRequest, listNotes, submitForm } from "./api";
import { loadConfig } from "./config";
import { NoteInput } from "./schema";
import { createSqliteStore } from "./store";

const json = "application/json";

describe("NoteInput", () => {
  it("trims the title and defaults the body", () => {
    expect(NoteInput.parse({ title: "  hi  " })).toEqual({ title: "hi", body: "" });
  });
  it("refuses an empty title, a long title, a long body and unknown fields", () => {
    expect(NoteInput.safeParse({ title: "   " }).success).toBe(false);
    expect(NoteInput.safeParse({ title: "x".repeat(121) }).success).toBe(false);
    expect(NoteInput.safeParse({ title: "x", body: "y".repeat(2001) }).success).toBe(false);
    expect(NoteInput.safeParse({ title: "x", extra: 1 }).success).toBe(false);
  });
});

describe("store and API", () => {
  it("adds and lists newest first, with cursor pagination", () => {
    const store = createSqliteStore(":memory:");
    for (let i = 1; i <= 5; i++) expect(createNote(store, json, JSON.stringify({ title: `n${i}` })).status).toBe(201);
    const page1 = listNotes(store, new URLSearchParams("limit=2")).body as { notes: { title: string }[]; next: number };
    expect(page1.notes.map((n) => n.title)).toEqual(["n5", "n4"]);
    const page2 = listNotes(store, new URLSearchParams(`limit=2&cursor=${page1.next}`)).body as { notes: { title: string }[]; next: number };
    expect(page2.notes.map((n) => n.title)).toEqual(["n3", "n2"]);
    const page3 = listNotes(store, new URLSearchParams(`limit=2&cursor=${page2.next}`)).body as { notes: unknown[]; next: number | null };
    expect(page3.notes).toHaveLength(1);
    expect(page3.next).toBeNull();
  });
  it("answers 415, 413 and 400 as the contract says", () => {
    const store = createSqliteStore(":memory:");
    expect(createNote(store, "text/plain", "{}").status).toBe(415);
    expect(createNote(store, null, "{}").status).toBe(415);
    expect(createNote(store, json, JSON.stringify({ title: "x", body: "y".repeat(17000) })).status).toBe(413);
    expect(createNote(store, json, "{not json").status).toBe(400);
    expect(createNote(store, json, JSON.stringify({ title: "" })).status).toBe(400);
    expect(createNote(store, "application/json; charset=utf-8", JSON.stringify({ title: "ok" })).status).toBe(201);
    expect(listNotes(store, new URLSearchParams("limit=0")).status).toBe(400);
    expect(listNotes(store, new URLSearchParams("limit=51")).status).toBe(400);
  });
  it("stores text as given, with no HTML handling at this layer", () => {
    const store = createSqliteStore(":memory:");
    const r = createNote(store, json, JSON.stringify({ title: "<script>x</script>" }));
    expect((r.body as { title: string }).title).toBe("<script>x</script>");
  });
});

describe("config", () => {
  it("defaults to an in-memory database and refuses an empty path", () => {
    expect(loadConfig({}).DATABASE_PATH).toBe(":memory:");
    expect(() => loadConfig({ DATABASE_PATH: "" })).toThrow(/Invalid configuration/);
  });
});

describe("request helpers", () => {
  const req = (body: string, headers: Record<string, string> = { "content-type": json }) =>
    new Request("http://x/api/notes", { method: "POST", body, headers });
  it("adds from a web Request and refuses an oversize body, declared or streamed", async () => {
    const store = createSqliteStore(":memory:");
    expect((await createNoteFromRequest(store, req(JSON.stringify({ title: "a" })))).status).toBe(201);
    const big = JSON.stringify({ title: "a", body: "b".repeat(20000) });
    expect((await createNoteFromRequest(store, req(big))).status).toBe(413);
    const stream = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(big)); c.close(); } });
    const chunked = new Request("http://x", { method: "POST", body: stream, headers: { "content-type": json }, duplex: "half" } as RequestInit);
    expect((await createNoteFromRequest(store, chunked)).status).toBe(413);
  });
  it("validates a form and reports field errors", () => {
    const store = createSqliteStore(":memory:");
    expect(submitForm(store, { title: "", body: "x" })).toEqual({ ok: false, errors: { title: "Title is required" }, values: { title: "", body: "x" } });
    expect(submitForm(store, { title: "ok", body: "" })).toEqual({ ok: true });
    expect(store.list({ limit: 5 }).notes).toHaveLength(1);
  });
});

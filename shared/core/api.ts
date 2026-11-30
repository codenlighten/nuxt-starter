import { fieldErrors, ListQuery, MAX_BODY_BYTES, NoteInput } from "./schema";
import type { NotesStore } from "./store";

/** Framework-neutral handlers: each starter's routes call these, so behaviour is identical across frameworks. */
export type ApiResult = { status: number; body: unknown };

export function createNote(store: NotesStore, contentType: string | null, raw: string): ApiResult {
  if (!contentType || (contentType.split(";")[0] ?? "").trim().toLowerCase() !== "application/json") {
    return { status: 415, body: { error: "unsupported_media_type" } };
  }
  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
    return { status: 413, body: { error: "too_large" } };
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { status: 400, body: { error: "invalid", issues: [{ path: [], message: "Body is not valid JSON" }] } };
  }
  const parsed = NoteInput.safeParse(json);
  if (!parsed.success) {
    return { status: 400, body: { error: "invalid", issues: parsed.error.issues.map(({ path, message }) => ({ path, message })) } };
  }
  return { status: 201, body: store.add(parsed.data) };
}

export function listNotes(store: NotesStore, params: URLSearchParams): ApiResult {
  const parsed = ListQuery.safeParse(Object.fromEntries(params));
  if (!parsed.success) {
    return { status: 400, body: { error: "invalid", issues: parsed.error.issues.map(({ path, message }) => ({ path, message })) } };
  }
  return { status: 200, body: store.list(parsed.data) };
}

export const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Content-Security-Policy": "frame-ancestors 'none'",
};

/**
 * Reads a request body as text, stopping as soon as it passes `max` bytes (so a huge body is never held whole).
 * Returns null when it is over the limit.
 */
export async function readTextLimited(body: ReadableStream<Uint8Array> | null, max = MAX_BODY_BYTES): Promise<string | null> {
  if (!body) return "";
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** createNote for a web Request (Next.js route handlers, SvelteKit endpoints). */
export async function createNoteFromRequest(store: NotesStore, request: Request): Promise<ApiResult> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return { status: 413, body: { error: "too_large" } };
  const raw = await readTextLimited(request.body);
  if (raw === null) return { status: 413, body: { error: "too_large" } };
  return createNote(store, request.headers.get("content-type"), raw);
}

/** Validates a submitted form; on success adds the note. Used by each framework's form handler. */
export function submitForm(store: NotesStore, form: { title: unknown; body: unknown }):
  { ok: true } | { ok: false; errors: Record<string, string>; values: { title: string; body: string } } {
  const values = { title: typeof form.title === "string" ? form.title : "", body: typeof form.body === "string" ? form.body : "" };
  const parsed = NoteInput.safeParse(values);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values };
  store.add(parsed.data);
  return { ok: true };
}

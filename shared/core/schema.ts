import { z } from "zod";

/** A note as the API accepts it. Titles are trimmed; both fields are plain text. */
export const NoteInput = z.object({
  title: z.string().trim().min(1, "Title is required").max(120, "Title is at most 120 characters"),
  body: z.string().max(2000, "Body is at most 2,000 characters").default(""),
}).strict();
export type NoteInput = z.infer<typeof NoteInput>;

export const ListQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.coerce.number().int().positive().optional(),
});
export type ListQuery = z.infer<typeof ListQuery>;

export type Note = { id: number; title: string; body: string; createdAt: string };

/** The JSON body limit for POST /api/notes. */
export const MAX_BODY_BYTES = 16 * 1024;

/** Field errors in a form-friendly shape: { title?: string, body?: string }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

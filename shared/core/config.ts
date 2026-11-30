import { z } from "zod";

const Env = z.object({
  DATABASE_PATH: z.string().min(1).default(":memory:"),
});
export type Config = z.infer<typeof Env>;

/** Reads the environment once; an invalid value stops the start with a clear message. */
export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const parsed = Env.safeParse(env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid configuration:\n${lines}`);
  }
  return parsed.data;
}

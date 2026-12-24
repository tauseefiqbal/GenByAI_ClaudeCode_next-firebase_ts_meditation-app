import "server-only";

/** Structured logs: one JSON line per event, searchable in Vercel and Cloud Logging. */
export function logError(event: string, error: unknown, context: Record<string, unknown> = {}) {
  const e =
    error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { message: String(error) };
  console.error(JSON.stringify({ severity: "ERROR", event, ...context, error: e }));
}

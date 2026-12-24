"use client";

import type { SaveSessionInput, StartSessionInput } from "@/lib/validations";

type Body = ({ action: "start" } & StartSessionInput) | ({ action: "save" } & SaveSessionInput);

async function post(body: Body) {
  const response = await fetch("/api/activity", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true, // Lets the last save finish while the page is closing.
  });
  if (!response.ok) throw new Error(`Activity request failed (${response.status})`);
  return (await response.json()) as { status: string };
}

export const newSessionId = () => crypto.randomUUID();

/**
 * Tracks one session. Saves run in order and never throw: losing a progress
 * update must not interrupt someone's meditation. The next save carries the
 * full total, so a missed one is made up for.
 */
export class SessionTracker {
  private queue: Promise<unknown>;
  private started = false;
  private closed = false;

  constructor(private readonly start: StartSessionInput) {
    this.queue = this.ensureStarted();
  }

  private async ensureStarted() {
    if (this.started) return;
    try {
      await post({ action: "start", ...this.start });
      this.started = true;
    } catch {
      // Retried with the next save.
    }
  }

  save(listenedSeconds: number, position: number, final = false): Promise<string | null> {
    if (this.closed) return Promise.resolve(null);
    if (final) this.closed = true;
    const run = async () => {
      await this.ensureStarted();
      if (!this.started) return null;
      try {
        const { status } = await post({
          action: "save",
          sessionId: this.start.sessionId,
          listenedSeconds,
          position,
          final,
        });
        return status;
      } catch {
        return null;
      }
    };
    const result = this.queue.then(run);
    this.queue = result;
    return result;
  }
}

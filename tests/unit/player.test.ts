// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clampSeek, cueIndexAt, fadeFactor, nextStatus, playedBetween } from "@/lib/utils/player";
import type { PlayerTrack } from "@/hooks/use-player";

describe("player transitions", () => {
  it("follows a normal session", () => {
    let s = nextStatus("idle", "LOAD");
    for (const [event, expected] of [
      ["PLAYING", "playing"],
      ["WAITING", "loading"],
      ["PLAYING", "playing"],
      ["PAUSE", "paused"],
      ["PLAYING", "playing"],
      ["END", "ended"],
    ] as const) {
      s = nextStatus(s, event);
      expect(s).toBe(expected);
    }
  });
  it("ignores events that don't apply", () => {
    expect(nextStatus("ended", "PAUSE")).toBe("ended");
    expect(nextStatus("idle", "PLAYING")).toBe("idle");
    expect(nextStatus("paused", "END")).toBe("paused");
  });
  it("can recover from an error", () => expect(nextStatus("error", "LOAD")).toBe("loading"));
});

describe("player maths", () => {
  it("measures across a loop point", () => {
    expect(playedBetween(10, 10.5, 48, true)).toBeCloseTo(0.5);
    expect(playedBetween(47.8, 0.2, 48, true)).toBeCloseTo(0.4);
    expect(playedBetween(47.8, 0.2, 48, false)).toBe(0);
  });
  it("finds captions, clamps seeks and fades", () => {
    const cues = [
      { at: 4, text: "a" },
      { at: 20, text: "b" },
    ];
    expect([cueIndexAt(cues, 0), cueIndexAt(cues, 4), cueIndexAt(cues, 99)]).toEqual([-1, 0, 1]);
    expect([clampSeek(-5, 60), clampSeek(80, 60)]).toEqual([0, 59]);
    expect([fadeFactor(60_000), fadeFactor(6000), fadeFactor(-1)]).toEqual([1, 0.5, 0]);
  });
});

/** Just enough of HTMLAudioElement to drive the real store. */
class FakeAudio extends EventTarget {
  static all: FakeAudio[] = [];
  loop = false;
  preload = "";
  volume = 1;
  playbackRate = 1;
  defaultPlaybackRate = 1;
  currentTime = 0;
  duration = 48;
  ended = false;
  paused = true;
  source = "";
  constructor() {
    super();
    FakeAudio.all.push(this);
  }
  set src(v: string) {
    this.source = v;
    this.currentTime = 0;
    queueMicrotask(() => this.dispatchEvent(new Event("loadedmetadata")));
  }
  removeAttribute() {
    this.source = "";
  }
  load() {
    this.currentTime = 0;
    queueMicrotask(() => this.dispatchEvent(new Event("loadedmetadata")));
  }
  play() {
    this.paused = false;
    queueMicrotask(() => this.dispatchEvent(new Event("playing")));
    return Promise.resolve();
  }
  pause() {
    if (!this.paused) {
      this.paused = true;
      this.dispatchEvent(new Event("pause"));
    }
  }
  /** Plays `seconds` in half-second steps, wrapping like a looping element. */
  advance(seconds: number) {
    for (let t = 0; t < seconds; t += 0.5) {
      this.currentTime = (this.currentTime + 0.5) % this.duration;
      this.dispatchEvent(new Event("timeupdate"));
    }
  }
}
const flush = () => new Promise((r) => setTimeout(r, 0));
const track: PlayerTrack = {
  id: "rain",
  slug: "rain",
  title: "Rain",
  thumbnailURL: "",
  audioURL: "/rain.wav",
  audioMode: "loop",
  kind: "sound",
  duration: 120,
  instructorName: "Maya",
  categoryName: "Relaxation",
};

describe("player store", () => {
  let posts: Record<string, unknown>[];
  async function setup() {
    vi.resetModules();
    FakeAudio.all = [];
    posts = [];
    vi.stubGlobal("Audio", FakeAudio);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        posts.push(body);
        return new Response(
          JSON.stringify({
            status:
              body.action === "save" && Number(body.listenedSeconds) >= 108
                ? "completed"
                : "in_progress",
          }),
        );
      }),
    );
    const { usePlayer } = await import("@/hooks/use-player");
    usePlayer.getState().setTracking(true);
    return usePlayer;
  }
  beforeEach(() => vi.unstubAllGlobals());

  it("loops a short file up to the session length, then records one completion", async () => {
    const player = await setup();
    player.getState().play(track);
    await flush();
    expect(player.getState().status).toBe("playing");
    FakeAudio.all[0]!.advance(130);
    await flush();
    await flush();
    expect(player.getState().status).toBe("ended");
    expect(player.getState().position).toBe(120);
    const starts = posts.filter((p) => p.action === "start");
    const finals = posts.filter((p) => p.final === true);
    expect(starts).toHaveLength(1);
    expect(finals).toHaveLength(1);
    expect(finals[0]!.listenedSeconds).toBeGreaterThanOrEqual(119);
  });

  it("doesn't count skipped time as listening", async () => {
    const player = await setup();
    player.getState().play(track);
    await flush();
    FakeAudio.all[0]!.advance(5);
    player.getState().seek(110);
    FakeAudio.all[0]!.advance(5);
    player.getState().stop();
    await flush();
    await flush();
    expect(posts.at(-1)).toMatchObject({ action: "save", final: true, listenedSeconds: 10 });
    expect(player.getState().track).toBeNull();
  });

  it("uses a single audio element for every session", async () => {
    const player = await setup();
    player.getState().play(track);
    await flush();
    player.getState().play({ ...track, id: "ocean", audioURL: "/ocean.wav" });
    await flush();
    expect(FakeAudio.all).toHaveLength(1);
    expect(FakeAudio.all[0]!.source).toBe("/ocean.wav");
  });

  it("resumes the same session from where it stopped", async () => {
    const player = await setup();
    player.getState().play(track, { resume: { sessionId: "abc", position: 60, listened: 60 } });
    await flush();
    expect(FakeAudio.all[0]!.currentTime).toBe(12);
    FakeAudio.all[0]!.advance(61);
    await flush();
    await flush();
    expect(posts.find((p) => p.final)).toMatchObject({ sessionId: "abc" });
    expect(player.getState().status).toBe("ended");
  });

  it("repeats as a new session", async () => {
    const player = await setup();
    player.getState().setRepeat(true);
    player.getState().play(track);
    await flush();
    FakeAudio.all[0]!.advance(125);
    await flush();
    await flush();
    expect(player.getState().status).toBe("playing");
    expect(new Set(posts.filter((p) => p.action === "start").map((p) => p.sessionId)).size).toBe(2);
  });

  it("stops when the sleep timer runs out", async () => {
    const player = await setup();
    player.getState().play(track);
    await flush();
    player.getState().setSleepTimer(0.0001);
    await new Promise((r) => setTimeout(r, 20));
    FakeAudio.all[0]!.advance(0.5);
    expect(player.getState()).toMatchObject({ track: null, status: "idle", sleepAt: null });
  });

  it("reports loading errors and lets the person retry", async () => {
    const player = await setup();
    player.getState().play(track);
    await flush();
    FakeAudio.all[0]!.dispatchEvent(new Event("error"));
    expect(player.getState().status).toBe("error");
    player.getState().toggle();
    await flush();
    expect(player.getState().status).toBe("playing");
  });
});

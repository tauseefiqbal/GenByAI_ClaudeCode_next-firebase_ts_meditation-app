"use client";

import { create } from "zustand";
import {
  clampSeek,
  cueIndexAt,
  fadeFactor,
  nextStatus,
  playedBetween,
  type PlayerEvent,
  type PlayerStatus,
} from "@/lib/utils/player";
import { newSessionId, SessionTracker } from "@/services/activity.service";
import type { MeditationSummary, TranscriptCue } from "@/types";

export type PlayerTrack = Pick<
  MeditationSummary,
  | "id"
  | "slug"
  | "title"
  | "thumbnailURL"
  | "audioURL"
  | "audioMode"
  | "kind"
  | "duration"
  | "instructorName"
  | "categoryName"
>;

export interface ResumePoint {
  sessionId: string;
  position: number;
  listened: number;
}

interface PlayerState {
  track: PlayerTrack | null;
  status: PlayerStatus;
  position: number;
  duration: number;
  volume: number;
  rate: number;
  repeat: boolean;
  /** Epoch ms when the sleep timer ends. */
  sleepAt: number | null;
  expanded: boolean;
  voice: boolean;
  cues: TranscriptCue[];
  cueIndex: number;
  /** Bumped whenever a session is finalized, so pages can refresh their data. */
  finishedCount: number;
  tracking: boolean;

  play: (track: PlayerTrack, options?: { resume?: ResumePoint; expand?: boolean }) => void;
  toggle: () => void;
  pause: () => void;
  stop: () => void;
  seek: (position: number) => void;
  skip: (seconds: number) => void;
  setVolume: (volume: number) => void;
  setRate: (rate: number) => void;
  setRepeat: (repeat: boolean) => void;
  setSleepTimer: (minutes: number | null) => void;
  setExpanded: (expanded: boolean) => void;
  setVoice: (voice: boolean) => void;
  setTracking: (tracking: boolean) => void;
}

const SAVE_EVERY_SECONDS = 30;

/**
 * One store and one <audio> element for the whole app, so two sessions can never
 * play at once and playback survives navigation. Native audio (rather than Web
 * Audio) keeps playing when a phone locks. State follows the element's own
 * events, so interruptions such as phone calls are reflected correctly.
 */
export const usePlayer = create<PlayerState>((set, get) => {
  let audio: HTMLAudioElement | null = null;
  let tracker: SessionTracker | null = null;
  let listened = 0;
  let lastTime = 0;
  let lastSaved = 0;
  let sleepInterval: ReturnType<typeof setInterval> | undefined;
  /** Position to apply once metadata for a new source is available. */
  let pendingSeek: number | null = null;

  const dispatch = (event: PlayerEvent) => set({ status: nextStatus(get().status, event) });

  /** For uploaded tracks whose real length differs from the listed one, report in listed seconds. */
  const reported = () => {
    const { track, duration } = get();
    return track && duration > 0 ? listened * (track.duration / duration) : listened;
  };

  function save(final = false) {
    if (!tracker || listened < 1) return;
    lastSaved = listened;
    const saving = tracker.save(reported(), get().position, final);
    if (final) {
      tracker = null;
      void saving.then(() => set({ finishedCount: get().finishedCount + 1 }));
    }
  }

  function beginSession(track: PlayerTrack, resume?: ResumePoint) {
    listened = resume?.listened ?? 0;
    lastSaved = listened;
    tracker = get().tracking
      ? new SessionTracker({
          sessionId: resume?.sessionId ?? newSessionId(),
          kind: "meditation",
          itemId: track.id,
        })
      : null;
  }

  /* Voice guidance: reads the session's own transcript with the device's speech voice. */
  const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
  const hush = () => canSpeak() && window.speechSynthesis.cancel();
  function speak(text: string) {
    const { voice, track, volume } = get();
    if (!voice || !canSpeak() || track?.audioMode !== "loop") return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.82;
    utterance.volume = Math.min(1, volume + 0.2);
    window.speechSynthesis.speak(utterance);
  }

  function finish() {
    const { track, repeat, sleepAt } = get();
    if (!track || !audio) return;
    set({ position: get().duration });
    save(true);
    // An ambient bed under a running sleep timer keeps going until the timer ends.
    const keepGoing = repeat || (sleepAt !== null && track.audioMode === "loop");
    if (keepGoing) {
      beginSession(track);
      audio.currentTime = 0;
      lastTime = 0;
      set({ position: 0, cueIndex: -1 });
      void audio.play().catch(() => dispatch("PAUSE"));
      return;
    }
    dispatch("END");
    audio.pause();
    hush();
  }

  function onTime() {
    const { track, duration, cues, cueIndex, status, sleepAt } = get();
    if (!audio || !track || status === "ended" || pendingSeek !== null) return;
    const delta = playedBetween(lastTime, audio.currentTime, audio.duration, audio.loop);
    lastTime = audio.currentTime;
    listened += delta;
    const position = audio.loop ? get().position + delta : audio.currentTime;
    set({ position: Math.min(position, duration) });

    const index = cueIndexAt(cues, position);
    if (index !== cueIndex) {
      set({ cueIndex: index });
      if (index > cueIndex && cues[index]) speak(cues[index].text);
    }
    if (sleepAt !== null) checkSleep();
    if (listened - lastSaved >= SAVE_EVERY_SECONDS) save();
    if (audio.loop && position >= duration) finish();
  }

  function checkSleep() {
    const { sleepAt, volume } = get();
    if (sleepAt === null || !audio) return;
    const left = sleepAt - Date.now();
    if (left <= 0) {
      get().stop();
      return;
    }
    audio.volume = volume * fadeFactor(left);
  }

  function clearSleep() {
    clearInterval(sleepInterval);
    sleepInterval = undefined;
    if (audio) audio.volume = get().volume;
    set({ sleepAt: null });
  }

  function element() {
    if (audio) return audio;
    audio = new Audio();
    audio.preload = "metadata";
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("playing", () => dispatch("PLAYING"));
    audio.addEventListener("waiting", () => dispatch("WAITING"));
    audio.addEventListener("pause", () => {
      if (audio?.ended || get().status === "ended") return;
      dispatch("PAUSE");
      hush();
      save();
    });
    audio.addEventListener("ended", finish);
    audio.addEventListener("error", () => {
      if (!get().track) return; // Clearing the source on stop also fires "error".
      save();
      hush();
      dispatch("FAIL");
    });
    audio.addEventListener("loadedmetadata", () => {
      const { track } = get();
      if (!audio || !track) return;
      if (!audio.loop && Number.isFinite(audio.duration)) set({ duration: audio.duration });
      if (pendingSeek !== null) {
        audio.currentTime = audio.loop ? pendingSeek % audio.duration : pendingSeek;
        lastTime = audio.currentTime;
        pendingSeek = null;
      }
    });
    // Not `beforeunload`: phones only fire pagehide.
    window.addEventListener("pagehide", () => save());
    return audio;
  }

  async function loadCues(track: PlayerTrack) {
    if (track.audioMode !== "loop" || track.kind === "sound" || track.kind === "music") return;
    try {
      const response = await fetch(`/api/meditations/${track.id}/transcript`);
      if (!response.ok) return;
      const { transcript } = (await response.json()) as { transcript: TranscriptCue[] };
      if (get().track?.id !== track.id) return;
      // Start from the current cue so its text shows and is spoken.
      set({ cues: transcript, cueIndex: cueIndexAt(transcript, get().position) - 1 });
    } catch {
      // The session still plays without its captions.
    }
  }

  function updateMediaSession(track: PlayerTrack) {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.instructorName,
      album: "Stillgrove",
      artwork: track.thumbnailURL
        ? [{ src: track.thumbnailURL, sizes: "960x640", type: "image/webp" }]
        : [],
    });
    const { toggle, stop, skip } = get();
    const handlers: [MediaSessionAction, () => void][] = [
      ["play", toggle],
      ["pause", toggle],
      ["stop", stop],
      ["seekbackward", () => skip(-15)],
      ["seekforward", () => skip(15)],
    ];
    for (const [action, handler] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Not every browser supports every action.
      }
    }
  }

  return {
    track: null,
    status: "idle",
    position: 0,
    duration: 0,
    volume: 0.8,
    rate: 1,
    repeat: false,
    sleepAt: null,
    expanded: false,
    voice: true,
    cues: [],
    cueIndex: -1,
    finishedCount: 0,
    tracking: false,

    play(track, { resume, expand } = {}) {
      const el = element();
      if (expand) set({ expanded: true });
      const { track: current, status } = get();
      if (current?.id === track.id && !resume && (status === "playing" || status === "paused")) {
        if (status === "paused") get().toggle();
        return;
      }
      save(true);
      hush();
      const position = clampSeek(resume?.position ?? 0, track.duration);
      pendingSeek = position;
      lastTime = 0;
      set({
        track,
        position,
        duration: track.duration,
        cues: [],
        cueIndex: -1,
        status: nextStatus(status, "LOAD"),
      });
      beginSession(track, resume);
      el.loop = track.audioMode === "loop";
      el.src = track.audioURL;
      el.volume = get().volume;
      el.defaultPlaybackRate = el.playbackRate = get().rate;
      // Called straight from a tap, as mobile browsers require.
      el.play().catch((error: DOMException) => {
        if (error.name === "NotAllowedError") dispatch("PAUSE");
        else if (error.name !== "AbortError") dispatch("FAIL");
      });
      void loadCues(track);
      updateMediaSession(track);
    },

    toggle() {
      const { track, status } = get();
      if (!audio || !track) return;
      if (status === "playing" || status === "loading") return audio.pause();
      if (status === "error") {
        // Pick up in the same session where the connection dropped.
        const position = get().position;
        pendingSeek = position;
        dispatch("LOAD");
        audio.load();
      }
      if (status === "ended") {
        beginSession(track);
        audio.currentTime = 0;
        lastTime = 0;
        set({ position: 0, cueIndex: -1 });
      }
      void audio.play().catch(() => dispatch("FAIL"));
    },

    pause: () => audio?.pause(),

    stop() {
      if (!audio) return;
      save(true);
      hush();
      clearSleep();
      set({ track: null, status: "idle", position: 0, expanded: false, cues: [], cueIndex: -1 });
      audio.pause();
      audio.removeAttribute("src"); // Releases the connection and decoder.
      audio.load();
    },

    seek(target) {
      const { duration, track, cues, status } = get();
      if (!audio || !track) return;
      const position = clampSeek(target, duration);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = audio.loop ? position % audio.duration : position;
        lastTime = audio.currentTime;
      } else pendingSeek = position;
      hush();
      set({ position, cueIndex: cueIndexAt(cues, position) });
      if (status === "ended") {
        beginSession(track);
        void audio.play().catch(() => dispatch("FAIL"));
      }
    },

    skip: (seconds) => get().seek(get().position + seconds),

    setVolume(volume) {
      set({ volume });
      if (audio) audio.volume = volume;
    },
    setRate(rate) {
      set({ rate });
      if (audio) audio.defaultPlaybackRate = audio.playbackRate = rate;
    },
    setRepeat: (repeat) => set({ repeat }),
    setSleepTimer(minutes) {
      clearSleep();
      if (minutes === null) return;
      set({ sleepAt: Date.now() + minutes * 60_000 });
      sleepInterval = setInterval(checkSleep, 1000);
    },
    setExpanded: (expanded) => set({ expanded }),
    setVoice(voice) {
      set({ voice });
      if (!voice) hush();
    },
    setTracking(tracking) {
      if (get().tracking === tracking) return;
      // Signed in mid-session: count from now. Signed out: stop reporting.
      set({ tracking });
      const { track, status } = get();
      if (!tracking) tracker = null;
      else if (track && status !== "ended") beginSession(track);
    },
  };
});

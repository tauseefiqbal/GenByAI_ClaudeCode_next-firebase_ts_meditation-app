import { seeded } from "./random";

/**
 * Original audio, synthesized from noise and sine waves. Each file is a short
 * bed that loops without a seam; the player repeats it for the session length.
 */
const RATE = 22_050;
const SECONDS = 48;
const N = RATE * SECONDS;
const FADE = RATE * 3;
const TAU = Math.PI * 2;

type Samples = Float32Array;

function make(length: number, fn: (i: number, t: number) => number): Samples {
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) out[i] = fn(i, i / RATE);
  return out;
}

/** Equal-power crossfade of the extra tail into the start, so the end meets the beginning. */
function seamless(source: Samples): Samples {
  const out = source.slice(0, N);
  for (let i = 0; i < FADE; i++) {
    const x = (i / FADE) * (Math.PI / 2);
    out[i] = source[i]! * Math.sin(x) + source[N + i]! * Math.cos(x);
  }
  return out;
}

function lowpass(input: Samples, cutoff: number) {
  const k = 1 - Math.exp((-TAU * cutoff) / RATE);
  let y = 0;
  return input.map((x) => (y += k * (x - y)));
}
function highpass(input: Samples, cutoff: number) {
  const low = lowpass(input, cutoff);
  return input.map((x, i) => x - low[i]!);
}
const noise = (seed: string) => {
  const rnd = seeded(seed);
  return make(N + FADE, () => rnd() * 2 - 1);
};
/** Frequencies snapped to whole cycles per loop, so tones are periodic by construction. */
const snap = (f: number) => Math.round(f * SECONDS) / SECONDS;

function pad(notes: number[], shimmer: number): Samples {
  const voices = notes.flatMap((f, n) =>
    [-0.35, 0, 0.35].map((detune, d) => ({
      f: snap(f + detune),
      lfo: snap(1 / (12 + ((n * 5 + d * 3) % 12))),
      phase: n * 1.7 + d * 2.3,
      gain: 1 / (1 + n * 0.55),
    })),
  );
  return make(N, (_, t) => {
    let v = 0;
    for (const o of voices) {
      const swell = 0.55 + 0.45 * Math.sin(TAU * o.lfo * t + o.phase);
      const a = TAU * o.f * t + o.phase;
      v +=
        o.gain *
        swell *
        (Math.sin(a) + shimmer * Math.sin(2 * a) + shimmer * 0.4 * Math.sin(3 * a));
    }
    return v;
  });
}

function addBell(target: Samples, at: number, frequency: number, gain: number) {
  const partials = [
    [1, 1, 5],
    [2.76, 0.45, 2.6],
    [5.4, 0.2, 1.3],
  ] as const;
  for (let i = 0; i < RATE * 9; i++) {
    const t = i / RATE;
    let v = 0;
    for (const [ratio, amp, decay] of partials)
      v += amp * Math.sin(TAU * frequency * ratio * t) * Math.exp(-t / decay);
    const at0 = (Math.floor(at * RATE) + i) % N; // Tails wrap around the loop point.
    target[at0]! += v * gain * Math.min(1, t / 0.008);
  }
}

function mixDown(...layers: [Samples, number][]) {
  return make(N, (i) => layers.reduce((s, [l, g]) => s + l[i]! * g, 0));
}
function normalizeTo(samples: Samples, peak: number) {
  let max = 0;
  for (const s of samples) max = Math.max(max, Math.abs(s));
  return samples.map((s) => (s / (max || 1)) * peak);
}

const rain = () => {
  const hiss = highpass(lowpass(noise("rain"), 5200), 500);
  const body = lowpass(noise("rain-body"), 380);
  const rnd = seeded("drops");
  const drops = new Float32Array(N + FADE);
  for (let d = 0; d < 1100; d++) {
    const start = Math.floor(rnd() * (N + FADE - 1200));
    const f = 900 + rnd() * 2600;
    const g = rnd() ** 3 * 0.5;
    for (let i = 0; i < 1000; i++)
      drops[start + i]! += g * Math.sin((TAU * f * i) / RATE) * Math.exp(-i / 130);
  }
  return seamless(make(N + FADE, (i) => hiss[i]! * 0.8 + body[i]! * 1.6 + drops[i]! * 0.5));
};
const ocean = () => {
  const wash = lowpass(noise("wash"), 1500);
  const foam = highpass(noise("foam"), 2200);
  const waveSeconds = SECONDS / 5;
  return seamless(
    make(N + FADE, (i, t) => {
      const x = (t % waveSeconds) / waveSeconds;
      const swell =
        x < 0.38
          ? Math.sin((x / 0.38) * (Math.PI / 2)) ** 2
          : Math.cos(((x - 0.38) / 0.62) * (Math.PI / 2)) ** 1.6;
      return wash[i]! * (0.25 + 1.5 * swell) + foam[i]! * 0.14 * Math.max(0, swell) ** 3;
    }),
  );
};
const wind = (seed: string) => {
  const base = lowpass(highpass(noise(seed), 120), 520);
  return seamless(base.map((v, i) => v * (0.6 + 0.4 * Math.sin((TAU * i) / RATE / 12))));
};
const forest = () => {
  const out = mixDown([wind("leaves"), 1.4]);
  const rnd = seeded("birds");
  for (let b = 0; b < 17; b++) {
    const at = rnd() * (SECONDS - 2);
    const f = 1900 + rnd() * 1500;
    const notes = 2 + Math.floor(rnd() * 4);
    const g = 0.03 + rnd() * 0.06;
    for (let n = 0; n < notes; n++) {
      const start = Math.floor((at + n * 0.17) * RATE);
      const len = Math.floor(RATE * 0.11);
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const x = i / len;
        phase += (TAU * (f + 420 * Math.sin(x * Math.PI) * (n % 2 ? 1 : -1))) / RATE;
        out[(start + i) % N]! += g * Math.sin(phase) * Math.sin(x * Math.PI) ** 2;
      }
    }
  }
  return out;
};
const stream = () => {
  const water = highpass(lowpass(noise("stream"), 2400), 320);
  const rnd = seeded("bubbles");
  const bubbles = new Float32Array(N + FADE);
  for (let d = 0; d < 1500; d++) {
    const start = Math.floor(rnd() * (N + FADE - 2200));
    const f = 380 + rnd() * 900;
    const g = rnd() ** 2 * 0.22;
    let phase = 0;
    for (let i = 0; i < 1800; i++) {
      phase += (TAU * f * (1 + i / 5200)) / RATE;
      bubbles[start + i]! += g * Math.sin(phase) * Math.exp(-i / 380) * Math.min(1, i / 60);
    }
  }
  return seamless(make(N + FADE, (i) => water[i]! * 0.7 + bubbles[i]!));
};
const night = () => {
  const chirpRate = snap(2.2);
  const crickets = make(N, (_, t) => {
    const gate = Math.max(0, Math.sin(TAU * chirpRate * t)) ** 6;
    const slow = 0.5 + 0.5 * Math.sin(TAU * snap(1 / 16) * t);
    return (
      Math.sin(TAU * snap(4150) * t) * (0.5 + 0.5 * Math.sin(TAU * snap(33) * t)) * gate * slow
    );
  });
  return mixDown([wind("night"), 1.2], [crickets, 0.05]);
};
const whiteNoise = () => seamless(lowpass(noise("white"), 7000));

function withBells(base: Samples, bells: [number, number][]) {
  const out = normalizeTo(base, 0.7);
  bells.forEach(([at, f]) => addBell(out, at, f, 0.07));
  return out;
}

export const SOUNDSCAPES = {
  "warm-pad": () =>
    withBells(pad([110, 164.81, 220, 277.18], 0.12), [
      [4, 440],
      [28, 554.37],
    ]),
  "dawn-pad": () =>
    withBells(pad([146.83, 220, 293.66, 369.99], 0.16), [
      [2, 587.33],
      [18, 440],
      [34, 739.99],
    ]),
  "deep-pad": () => pad([73.42, 110, 146.83, 174.61], 0.1),
  "sleep-music": () =>
    withBells(pad([98, 146.83, 196, 246.94], 0.1), [
      [3, 392],
      [15, 293.66],
      [27, 493.88],
      [39, 392],
    ]),
  rain,
  ocean,
  forest,
  stream,
  night,
  "white-noise": whiteNoise,
} satisfies Record<string, () => Samples>;
export type SoundscapeName = keyof typeof SOUNDSCAPES;

/** 16-bit mono WAV: loops cleanly, plays everywhere, needs no encoder. */
export function renderWav(name: SoundscapeName): Buffer {
  const samples = normalizeTo(SOUNDSCAPES[name](), 0.6);
  const buffer = Buffer.alloc(44 + samples.length * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + samples.length * 2, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(RATE, 24);
  buffer.writeUInt32LE(RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) =>
    buffer.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2),
  );
  return buffer;
}

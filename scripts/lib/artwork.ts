import sharp from "sharp";
import { seeded } from "./random";

/** Original layered landscapes, drawn as SVG and rasterized. No third-party imagery. */
interface Palette {
  sky: [string, string, string];
  sun: string;
  far: string;
  near: string;
  night?: boolean;
}

export const PALETTES = {
  dawn: { sky: ["#c9cfe0", "#eddcd3", "#f8ebd7"], sun: "#fff6e2", far: "#bfc4c9", near: "#40594b" },
  sage: { sky: ["#cddcd2", "#e6ebdc", "#f7f2e2"], sun: "#fffbee", far: "#b4c7b7", near: "#2c4839" },
  lavender: {
    sky: ["#b3aed0", "#d9cbdc", "#f3e2da"],
    sun: "#fff2e4",
    far: "#ada8c6",
    near: "#453f61",
  },
  dusk: { sky: ["#6f7a9e", "#c39fa8", "#efc9a7"], sun: "#ffe7c4", far: "#9488a3", near: "#312f47" },
  sand: { sky: ["#dfd6c4", "#f0e2cb", "#faf0dc"], sun: "#fffaf0", far: "#d3bfa0", near: "#77593d" },
  mist: { sky: ["#c5d5d9", "#dfe7e4", "#f2f2ea"], sun: "#ffffff", far: "#b5c8c9", near: "#38535a" },
  night: {
    sky: ["#141f33", "#2c3a57", "#5b6284"],
    sun: "#f4eed8",
    far: "#4a557a",
    near: "#0f1826",
    night: true,
  },
  forestNight: {
    sky: ["#13221f", "#28413a", "#53705f"],
    sun: "#efeedb",
    far: "#3f5c50",
    near: "#0c1714",
    night: true,
  },
} satisfies Record<string, Palette>;
export type PaletteName = keyof typeof PALETTES;
export type SceneKind = "hills" | "water" | "forest" | "dunes";

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function mix(a: string, b: string, t: number) {
  const [x, y] = [hex(a), hex(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v + (y[i]! - v) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function figure(x: number, y: number, s: number, color: string) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="${color}">
    <circle cx="0" cy="-92" r="13"/><circle cx="0" cy="-107" r="5.5"/>
    <path d="M-5 -82h10l1 8c14 3 22 9 25 22l9 34c1 5-6 8-9 3l-13-28-2 25c22 1 42 7 49 15 5 6-1 11-10 11h-110c-9 0-15-5-10-11 7-8 27-14 49-15l-2-25-13 28c-3 5-10 2-9-3l9-34c3-13 11-19 25-22z"/>
  </g>`;
}

export function sceneSvg(opts: {
  seed: string;
  palette: PaletteName;
  kind: SceneKind;
  width: number;
  height: number;
  sunX?: number;
  person?: boolean;
}) {
  const { width: w, height: h, kind } = opts;
  const p: Palette = PALETTES[opts.palette];
  const rnd = seeded(opts.seed);
  const between = (a: number, b: number) => a + rnd() * (b - a);
  const horizon = h * (kind === "water" ? 0.6 : 0.5);
  const sunX = w * (opts.sunX ?? between(0.28, 0.74));
  const sunY = horizon - h * between(0.16, 0.26);
  const sunR = h * between(0.055, 0.085);
  const out: string[] = [];

  if (p.night)
    for (let i = 0; i < 110; i++)
      out.push(
        `<circle cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * horizon * 0.9).toFixed(1)}" r="${(h * between(0.0006, 0.0019)).toFixed(2)}" fill="#fff" opacity="${between(0.25, 0.85).toFixed(2)}"/>`,
      );

  out.push(`<circle cx="${sunX}" cy="${sunY}" r="${sunR * 5.5}" fill="url(#glow)"/>`);
  out.push(`<circle cx="${sunX}" cy="${sunY}" r="${sunR}" fill="${p.sun}" opacity=".95"/>`);

  const ridgeAt = (base: number, amp: number) => {
    const waves = [1, 2.1, 4.3, 9.1].map((f, i) => ({
      f: f * between(0.8, 1.2),
      a: amp / (i * 1.5 + 1),
      o: rnd() * 6.283,
    }));
    return (x: number) =>
      base + waves.reduce((s, k) => s + Math.sin((x / w) * k.f * 6.283 * 0.7 + k.o) * k.a, 0) * 0.5;
  };
  const layer = (y: (x: number) => number, color: string, id: string) => {
    const pts = Array.from(
      { length: 121 },
      (_, i) => `${((i / 120) * w).toFixed(1)} ${y((i / 120) * w).toFixed(1)}`,
    );
    out.push(
      `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${mix(color, p.sky[2], p.night ? 0.12 : 0.45)}"/></linearGradient>`,
    );
    out.push(`<path d="M0 ${h}L${pts.join("L")}L${w} ${h}Z" fill="url(#${id})"/>`);
  };

  const layers = kind === "water" ? 3 : 5;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const depth = kind === "water" ? t * 0.45 : t;
    const base = kind === "water" ? horizon - h * 0.1 * (1 - t) : horizon + h * 0.42 * t ** 1.15;
    const y = ridgeAt(
      base,
      h * (kind === "dunes" ? 0.07 : 0.1) * (kind === "water" ? 0.6 : 1 - t * 0.35),
    );
    layer(y, mix(p.far, p.near, depth ** 1.25), `l${i}`);

    if (kind === "forest" && i >= 2) {
      const size = h * (0.05 + 0.075 * (i - 2));
      const color = mix(p.far, p.near, Math.min(1, depth ** 1.25 + 0.1));
      for (let x = -size; x < w + size; x += size * between(0.3, 1.1)) {
        const ty = y(Math.min(w, Math.max(0, x))) + size * 0.15;
        const th = size * between(1, 2.1);
        const tw = th * 0.19;
        const tiers = [0, 0.27, 0.52].map((k) => {
          const ww = tw * (0.5 + k);
          return `M${x} ${ty - th * (1 - k * 0.85)}L${x + ww} ${ty - th * (0.55 - k * 0.8)}L${x - ww} ${ty - th * (0.55 - k * 0.8)}Z`;
        });
        out.push(
          `<path d="${tiers.join("")}M${x + tw * 0.12} ${ty}h${-tw * 0.24}v${-th * 0.4}h${tw * 0.24}Z" fill="${color}"/>`,
        );
      }
    }
    if (i < layers - 1)
      out.push(
        `<ellipse cx="${w * between(0.2, 0.8)}" cy="${base + h * 0.07}" rx="${w * 0.6}" ry="${h * 0.06}" fill="url(#mist)"/>`,
      );
  }

  if (kind === "water") {
    out.push(
      `<rect x="0" y="${horizon}" width="${w}" height="${h - horizon}" fill="url(#water)"/>`,
    );
    for (let i = 0; i < 46; i++) {
      const t = i / 46;
      const y = horizon + 3 + (h - horizon) * t ** 1.5;
      const spread = sunR * (0.8 + t * 3.5);
      const len = between(0.4, 1.3) * spread;
      out.push(
        `<rect x="${sunX - len / 2 + between(-0.4, 0.4) * spread}" y="${y}" width="${len}" height="${Math.max(1, h * 0.0022 * (1 + t * 2))}" rx="2" fill="${p.sun}" opacity="${(0.5 * (1 - t * 0.75)).toFixed(2)}"/>`,
      );
    }
  }
  if (opts.person) {
    const px = w * 0.735;
    out.push(
      `<path d="M${w * 0.42} ${h}C${w * 0.52} ${h * 0.86} ${w * 0.62} ${h * 0.785} ${px} ${h * 0.785}S${w * 0.93} ${h * 0.86} ${w} ${h * 0.84}V${h}Z" fill="${mix(p.near, "#0c1712", 0.35)}"/>`,
    );
    out.push(figure(px, h * 0.79, h / 620, mix(p.near, "#0c1712", 0.35)));
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset=".42" stop-color="${p.sky[1]}"/><stop offset=".7" stop-color="${p.sky[2]}"/></linearGradient>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(p.sky[2], p.far, 0.35)}"/><stop offset="1" stop-color="${mix(p.far, p.near, 0.7)}"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="${p.sun}" stop-opacity="${p.night ? 0.3 : 0.75}"/><stop offset="1" stop-color="${p.sun}" stop-opacity="0"/></radialGradient>
<radialGradient id="mist"><stop offset="0" stop-color="${p.sky[2]}" stop-opacity="${p.night ? 0.16 : 0.6}"/><stop offset="1" stop-color="${p.sky[2]}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${w}" height="${h}" fill="url(#sky)"/>
${out.join("\n")}
</svg>`;
}

export function renderWebp(svg: string, quality = 82) {
  return sharp(Buffer.from(svg)).webp({ quality, effort: 5 }).toBuffer();
}

/** Renders the few images that ship with the site itself. Run after changing the artwork code. */
import { writeFile } from "node:fs/promises";
import sharp from "sharp";
import { renderWebp, sceneSvg } from "./lib/artwork";

const scenes = [
  {
    file: "hero.webp",
    seed: "hero-4",
    palette: "sage",
    kind: "forest",
    width: 2400,
    height: 1350,
    sunX: 0.735,
    person: true,
  },
  {
    file: "sleep.webp",
    seed: "sleep-2",
    palette: "night",
    kind: "water",
    width: 2000,
    height: 1000,
    sunX: 0.72,
  },
  {
    file: "about.webp",
    seed: "about-1",
    palette: "lavender",
    kind: "water",
    width: 1600,
    height: 1000,
  },
] as const;

await Promise.all(
  scenes.map(async ({ file, ...scene }) =>
    writeFile(`public/images/${file}`, await renderWebp(sceneSvg(scene), 80)),
  ),
);
const og = sceneSvg({
  seed: "hero-4",
  palette: "sage",
  kind: "forest",
  width: 1200,
  height: 630,
  sunX: 0.735,
  person: true,
}).replace(
  "</svg>",
  `<text x="80" y="250" font-family="Georgia,serif" font-size="76" fill="#22332a">Stillgrove</text><text x="82" y="310" font-family="Georgia,serif" font-size="32" fill="#2f4a3c">Find your calm.</text></svg>`,
);
await writeFile(
  "public/images/og.png",
  await sharp(Buffer.from(og)).png({ palette: true }).toBuffer(),
);
console.log("Artwork written to public/images.");

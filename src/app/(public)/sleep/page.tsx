import Image from "next/image";
import { MoonStar } from "lucide-react";
import { MeditationCard } from "@/components/meditation/meditation-card";
import { SleepTimerPicker } from "@/components/audio-player/sleep-timer-picker";
import { EmptyState } from "@/components/ui/display";
import { pageMetadata } from "@/lib/metadata";
import { getCatalog } from "@/server/content";
import type { MeditationKind } from "@/types";

export const metadata = pageMetadata(
  "Sleep and relaxation",
  "Free sleep meditations, bedtime stories, rain, ocean waves, white noise and sleep music, with a sleep timer.",
  "/sleep",
);

const SECTIONS: { title: string; text: string; kinds: MeditationKind[] }[] = [
  { title: "Bedtime stories", text: "Quiet stories where nothing much happens.", kinds: ["story"] },
  { title: "Sleep meditations", text: "Guidance that gets sparser as you go.", kinds: ["sleep"] },
  {
    title: "Sounds and sleep music",
    text: "Rain, waves, birdsong and white noise. These keep playing until your timer ends.",
    kinds: ["sound", "music"],
  },
];

export default async function SleepPage() {
  const catalog = await getCatalog();
  const sections = SECTIONS.map((s) => ({
    ...s,
    items: catalog.filter((m) => s.kinds.includes(m.kind)),
  })).filter((s) => s.items.length);
  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#141f33] text-[#f3efe2]">
        <Image
          src="/images/sleep.webp"
          alt=""
          fill
          preload
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="container-page py-20 sm:py-28">
          <h1 className="heading-display max-w-xl text-4xl sm:text-6xl">Let the day go dark</h1>
          <p className="mt-5 max-w-md text-lg">
            Choose a story or a sound, set a timer, and put your phone face down.
          </p>
          <div className="mt-9">
            <SleepTimerPicker />
          </div>
        </div>
      </section>
      <div className="container-page space-y-20 py-20">
        {sections.length === 0 && (
          <EmptyState icon={MoonStar} title="No sleep sessions yet">
            Check back soon.
          </EmptyState>
        )}
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="heading-display text-3xl">{s.title}</h2>
            <p className="mt-2 text-muted-foreground">{s.text}</p>
            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {s.items.map((m) => (
                <MeditationCard key={m.id} meditation={m} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

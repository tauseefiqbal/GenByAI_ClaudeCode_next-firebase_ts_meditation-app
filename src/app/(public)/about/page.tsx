import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/display";
import { SITE } from "@/lib/constants";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "About us",
  "Why Stillgrove exists, what we mean by mindfulness, and what we're trying to build.",
  "/about",
);

const AIMS = [
  [
    "Free, all of it",
    "Every session is open to everyone. An account only adds history, favorites and a journal.",
  ],
  ["Quiet by design", "No ads, no streak guilt, no pop-ups asking you to come back."],
  [
    "Private by default",
    "Your journal can be read by you and nobody else, including our administrators.",
  ],
  ["Usable by anyone", "Captions, keyboard control and reduced motion are part of the design."],
];

export default function AboutPage() {
  return (
    <div className="container-page py-14 sm:py-20">
      <PageHeader title="A quieter corner of the internet">
        Stillgrove is a place to practise paying attention, for five minutes or fifty, without being
        sold anything.
      </PageHeader>
      <div className="relative mt-12 aspect-16/8 overflow-hidden rounded-[2rem]">
        <Image
          src="/images/about.webp"
          alt="Low sun over a still lake at dusk"
          fill
          preload
          sizes="(min-width: 1216px) 1136px, 92vw"
          className="object-cover"
        />
      </div>
      <div className="mt-16 grid gap-14 lg:grid-cols-2">
        <section>
          <h2 className="heading-display text-3xl">What we mean by mindfulness</h2>
          <div className="mt-5 space-y-4 leading-relaxed text-muted-foreground">
            <p>
              Mindfulness is noticing what&apos;s happening while it&apos;s happening, and being
              reasonably kind about it. It doesn&apos;t ask you to empty your mind, believe anything
              or sit on the floor.
            </p>
            <p>
              Your attention will wander. The practice is in coming back, and you get to do that as
              many times as you need.
            </p>
          </div>
        </section>
        <section>
          <h2 className="heading-display text-3xl">What it can offer</h2>
          <div className="mt-5 space-y-4 leading-relaxed text-muted-foreground">
            <p>
              Many people find that regular meditation helps them unwind, concentrate and respond to
              difficult moments with a little more space. Experiences vary, and some days it will
              feel like nothing at all.
            </p>
            <p>
              It isn&apos;t a treatment for any condition. If you&apos;re struggling, please talk to
              a health professional. Meditation can sit alongside their care, but it can&apos;t
              replace it.
            </p>
          </div>
        </section>
      </div>
      <section className="mt-16">
        <h2 className="heading-display text-3xl">What we&apos;re building toward</h2>
        <dl className="mt-7 grid gap-x-12 gap-y-8 border-t pt-8 sm:grid-cols-2">
          {AIMS.map(([title, text]) => (
            <div key={title}>
              <dt className="font-bold">{title}</dt>
              <dd className="mt-1.5 text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="mt-16 rounded-[2rem] bg-sage p-8 text-sage-foreground sm:p-12">
        <h2 className="heading-display text-3xl">Get in touch</h2>
        <p className="mt-3 max-w-xl">
          Write to{" "}
          <a
            className="font-semibold underline underline-offset-4"
            href={`mailto:${SITE.contactEmail}`}
          >
            {SITE.contactEmail}
          </a>
          , or use the contact form.
        </p>
        <Button asChild className="mt-6">
          <Link href="/contact">Contact us</Link>
        </Button>
      </section>
    </div>
  );
}

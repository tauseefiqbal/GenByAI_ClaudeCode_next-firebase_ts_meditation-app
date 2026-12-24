import { LegalPage } from "@/components/layout/legal-page";
import { SITE } from "@/lib/constants";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "Terms and conditions",
  "The terms for using Stillgrove.",
  "/terms",
);

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms and conditions"
      updated="December 24, 2026"
      sections={[
        [
          "Using Stillgrove",
          [
            "Stillgrove is free for personal, non-commercial use. By creating an account you agree to these terms.",
          ],
        ],
        [
          "Not medical advice",
          [
            "Our sessions and exercises are for general wellbeing. They aren't medical or psychological treatment. Stop if anything feels uncomfortable, and speak to a health professional about any concerns.",
            "Don't use guided sessions or sleep content while driving or doing anything that needs your full attention.",
          ],
        ],
        [
          "Your account",
          [
            "Keep your sign-in details to yourself, and give us accurate information. We may disable accounts that are used to harm the service or other people.",
          ],
        ],
        [
          "Your content",
          ["Your journal belongs to you. We store it only so that you can read it."],
        ],
        [
          "Our content",
          [
            "Sessions, stories, artwork and sounds on Stillgrove are original demonstration content. Please don't redistribute or sell them.",
          ],
        ],
        [
          "Availability",
          [
            "We try to keep things running, but we can't promise the service will always be available or free of errors.",
          ],
        ],
        ["Questions", [`Write to ${SITE.contactEmail}.`]],
        [
          "About this document",
          [
            "Stillgrove is a demonstration project. Have a qualified person review these terms before using them for a public service.",
          ],
        ],
      ]}
    />
  );
}

import { LegalPage } from "@/components/layout/legal-page";
import { SITE } from "@/lib/constants";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "Privacy policy",
  "What Stillgrove stores, why, and the choices you have.",
  "/privacy",
);

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="December 24, 2026"
      sections={[
        [
          "The short version",
          [
            "We store what's needed to run your account and show your progress. We don't sell data, show ads or use tracking cookies.",
          ],
        ],
        [
          "What we store",
          [
            "Account details: your name, email address, and profile picture if you add one. Passwords are handled by Firebase Authentication, and we never see or store them.",
            "Practice data: the sessions you play, how long you listen, your favorites, programs, goals and reminder settings.",
            "Journal entries: the text, mood and tags you write.",
            "Contact messages: whatever you send through the contact form, kept for up to 12 months.",
          ],
        ],
        [
          "Who can see it",
          [
            "Your journal, history, favorites and program progress are locked to your account. Our administration tools don't show them.",
            "Administrators can see your name, email address, the date you joined and whether your account is active. They also see anonymous totals, such as how often a session has been played.",
            "Our service runs on Google Firebase and Vercel, which process data on our behalf.",
          ],
        ],
        [
          "Cookies and storage",
          [
            "We use one essential cookie to keep you signed in. Your browser also stores your sign-in state and theme choice. If bot protection is turned on, Google reCAPTCHA may set its own storage.",
          ],
        ],
        [
          "Reminders",
          [
            "We send reminders only if you turn them on, and you can turn them off in settings at any time. Browser notifications also need your permission in the browser.",
          ],
        ],
        [
          "Your choices",
          [
            `You can edit your profile and delete journal entries, favorites and program progress yourself. To get a copy of your data or delete your account, write to ${SITE.contactEmail}.`,
          ],
        ],
        [
          "About this document",
          [
            "Stillgrove is a demonstration project. Have a qualified person review this policy before using it for a public service.",
          ],
        ],
      ]}
    />
  );
}

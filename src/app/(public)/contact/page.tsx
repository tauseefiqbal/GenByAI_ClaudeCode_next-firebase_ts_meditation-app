import { ContactForm } from "@/components/layout/contact-form";
import { PageHeader } from "@/components/ui/display";
import { SITE } from "@/lib/constants";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "Contact us",
  "Send the Stillgrove team a question, an idea or a bug report.",
  "/contact",
);

export default function ContactPage() {
  return (
    <div className="container-page grid gap-14 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <PageHeader title="Say hello">Questions, ideas and bug reports are all welcome.</PageHeader>
        <p className="mt-6">
          You can also write to{" "}
          <a
            className="font-semibold underline underline-offset-4"
            href={`mailto:${SITE.contactEmail}`}
          >
            {SITE.contactEmail}
          </a>
          .
        </p>
        <p className="mt-8 rounded-3xl bg-muted p-6 text-sm">
          We can&apos;t offer crisis support. If you or someone near you is in danger, contact your
          local emergency services.
        </p>
      </div>
      <ContactForm />
    </div>
  );
}

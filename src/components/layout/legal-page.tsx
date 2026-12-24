export function LegalPage({
  title,
  updated,
  sections,
}: {
  title: string;
  updated: string;
  sections: [string, string[]][];
}) {
  return (
    <article className="container-page max-w-3xl py-14 sm:py-20">
      <h1 className="heading-display text-4xl sm:text-5xl">{title}</h1>
      <p className="mt-4 text-muted-foreground">Last updated {updated}</p>
      <div className="mt-10 space-y-10">
        {sections.map(([heading, paragraphs]) => (
          <section key={heading}>
            <h2 className="heading-display text-2xl">{heading}</h2>
            {paragraphs.map((p) => (
              <p key={p} className="mt-3 leading-relaxed text-muted-foreground">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>
    </article>
  );
}

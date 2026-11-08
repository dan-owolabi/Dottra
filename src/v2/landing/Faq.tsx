/** Only what's true today. Pricing and usage rights are the owner's to write. */
const QUESTIONS = [
  { q: "Do I need to install anything?", a: "No, it runs in your browser." },
  { q: "Where are my patterns saved?", a: "In your account, so they're there wherever you sign in." },
  { q: "What can I export?", a: "MP4 and GIF video, PNG and SVG images, CSS and React code." },
  { q: "Can I share a pattern?", a: "Yes, a share link opens a read-only preview." },
];

/** pryzm.design's FAQ: the label and a big heading on the left, every answer listed open on the right */
export function Faq() {
  return (
    <section id="faq" className="scroll-mt-[24px] w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px] mt-[120px] md:mt-[160px] grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-[32px] md:gap-[64px]">
      <div>
        <p className="text-ds-caption font-medium uppercase tracking-[0.08em] text-ds-fg-muted">FAQ</p>
        <h2 className="mt-[10px] text-ds-display font-medium text-ds-fg-strong">Good questions, answered.</h2>
      </div>
      <dl className="flex flex-col">
        {QUESTIONS.map(({ q, a }) => (
          <div key={q} className="py-[18px] border-t border-ds-hairline first:border-t-0 first:pt-0">
            <dt className="text-ds-heading font-medium text-ds-fg-strong">{q}</dt>
            <dd className="mt-[6px] text-ds-label text-ds-fg-muted">{a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

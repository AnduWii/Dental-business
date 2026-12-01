import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

// ---------------------------------------------------------------------------
// A small, data-driven renderer for legal/policy pages (privacy, DPA).
// Content is supplied as plain strings so apostrophes/quotes don't need JSX
// escaping, and every page gets identical, readable prose styling + the same
// site header/footer chrome as the marketing site.
// ---------------------------------------------------------------------------

export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "note"; text: string }
  | { type: "table"; columns: [string, string]; rows: Array<[string, string]> }
  | { type: "contact"; email: string };

export type LegalSection = { heading: string; blocks: LegalBlock[] };


function Block({ block }: { block: LegalBlock }) {
  switch (block.type) {
    case "p":
      return <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{block.text}</p>;
    case "ul":
      return (
        <ul className="mt-3 space-y-2">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-2.5 text-[15px] leading-relaxed text-slate-600">
              <span className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-brand-300" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "note":
      return (
        <p className="mt-4 rounded-md border border-brand-100 bg-brand-50 px-4 py-3 text-[14px] leading-relaxed text-brand-900">
          {block.text}
        </p>
      );
    case "table":
      return (
        <div className="mt-4 overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead>
              <tr className="bg-slate-50 text-brand-900">
                <th className="border-b border-slate-200 px-4 py-2.5 font-semibold">
                  {block.columns[0]}
                </th>
                <th className="border-b border-slate-200 px-4 py-2.5 font-semibold">
                  {block.columns[1]}
                </th>
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i} className="align-top">
                  <td className="border-b border-slate-100 px-4 py-2.5 font-medium text-brand-900">
                    {row[0]}
                  </td>
                  <td className="border-b border-slate-100 px-4 py-2.5 text-slate-600">{row[1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "contact":
      return (
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
          Email us at{" "}
          <a
            href={`mailto:${block.email}`}
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            {block.email}
          </a>
          .
        </p>
      );
  }
}

export function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro?: string;
  sections: LegalSection[];
}) {
  return (
    <main className="min-h-screen bg-white">
      <SiteHeader />

      <article className="mx-auto max-w-[760px] px-6 py-16 sm:px-8">
        <h1 className="font-display text-[36px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[44px]">
          {title}
        </h1>
        <p className="mt-3 font-mono text-[12px] text-slate-400">Last updated {updated}</p>
        {intro ? (
          <p className="mt-6 text-[16px] leading-relaxed text-slate-700">{intro}</p>
        ) : null}

        {sections.map((section, i) => (
          <section key={i} className="mt-10">
            <h2 className="font-display text-[22px] leading-snug tracking-[-0.005em] text-brand-900">{section.heading}</h2>
            {section.blocks.map((block, j) => (
              <Block key={j} block={block} />
            ))}
          </section>
        ))}
      </article>

      <SiteFooter />
    </main>
  );
}

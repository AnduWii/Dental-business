import { BRAND } from "@/lib/constants";

// Accessibility statement, shown as a footnote in both footers (landing page
// and the shared SiteFooter). Kept to what is true: we aim for WCAG 2.1 AA,
// we do not claim to meet it, and we give two ways to reach a person.
// slate-600 on purpose: the lighter footer greys fail AA contrast at 13px.
export function AccessibilityNote() {
  const link = "underline underline-offset-2 transition-colors duration-150 hover:text-slate-900";
  return (
    <p id="accessibility" className="mt-3 max-w-[60em] leading-relaxed text-slate-600">
      <span className="font-medium text-slate-700">Accessibility.</span> We want this site to
      work for everyone, including people who use a screen reader or only a keyboard, and we aim
      to meet WCAG 2.1 level AA. If anything is hard to use, or you need it in another format,
      email{" "}
      <a href={`mailto:${BRAND.supportEmail}`} className={link}>
        {BRAND.supportEmail}
      </a>{" "}
      or call{" "}
      <a href={BRAND.phoneHref} className={link}>
        {BRAND.phone}
      </a>{" "}
      and we will help.
    </p>
  );
}

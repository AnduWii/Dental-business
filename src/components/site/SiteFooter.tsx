import Link from "next/link";
import { BRAND } from "@/lib/constants";
import { AccessibilityNote } from "./AccessibilityNote";
import { SITE_NAV, SiteLogo } from "./SiteHeader";

const linkClass = "text-slate-600 transition-colors duration-150 hover:text-slate-900";

const COLUMNS: Array<{ title: string; links: Array<{ href: string; label: string }> }> = [
  { title: "Product", links: SITE_NAV.filter((l) => l.href !== "/contact") },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/dpa", label: "Data Processing Agreement" },
    ],
  },
  {
    title: "Contact",
    links: [
      { href: "/contact", label: "Contact us" },
      { href: "/login", label: "Customer sign in" },
    ],
  },
];

// Shared footer for the inner pages. Mirrors the landing page footer.
export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white py-14">
      <div className="mx-auto grid max-w-[1080px] gap-10 px-6 text-[14px] sm:grid-cols-2 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr] xl:max-w-[1240px] [&>*]:min-w-0">
        <div>
          <div className="flex items-center gap-2.5">
            <SiteLogo className="h-7 w-auto" />
            <span className="text-base font-bold tracking-tight text-brand-900">{BRAND.name}</span>
          </div>
          <p className="mt-4 max-w-[22em] leading-relaxed text-slate-500">
            The text message assistant for businesses that book by phone. Built in Ontario. {BRAND.tagline}
          </p>
          <ul className="mt-4 space-y-1.5 text-slate-600">
            <li>
              <a href={BRAND.phoneHref} className={linkClass}>{BRAND.phone}</a>
            </li>
            <li>
              <a href={`mailto:${BRAND.supportEmail}`} className={linkClass}>{BRAND.supportEmail}</a>
            </li>
            <li className="text-slate-500">{BRAND.location}</li>
          </ul>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <p className="text-[12px] font-medium text-slate-500">{col.title}</p>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkClass}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-12 max-w-[1080px] px-6 sm:px-8 xl:max-w-[1240px]">
        <div className="border-t border-slate-200 pt-6 text-[13px] text-slate-600">
          <p>© {new Date().getFullYear()} {BRAND.name}</p>
          <AccessibilityNote />
        </div>
      </div>
    </footer>
  );
}

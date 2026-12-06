import Link from "next/link";
import { BRAND } from "@/lib/constants";
import { MobileMenu } from "./MobileMenu";

// Shared header for the inner pages (contact, legal, sign in, sign up), so they
// read as the same site as the landing page. The landing page still renders its
// own sticky header with in-page anchors; these links point back to them.
export const SITE_NAV: Array<{ href: string; label: string }> = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#questions", label: "Questions" },
  { href: "/contact", label: "Contact" },
];

export function SiteLogo({ className = "h-8 w-auto" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/catchline-mark-2026-12.png" alt="" className={className} />;
}

export function SiteHeader({ cta = true }: { cta?: boolean }) {
  return (
    <header className="relative z-20 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-3 px-4 py-3 sm:px-8 sm:py-4 xl:max-w-[1240px]">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <SiteLogo />
          <span className="text-lg font-bold tracking-tight text-brand-900">
            {BRAND.name}
            <span className="align-top text-[0.6em] font-normal text-slate-400">™</span>
          </span>
        </Link>
        <nav className="flex items-center gap-4 text-sm sm:gap-6">
          <div className="hidden items-center gap-6 lg:flex">
            {SITE_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-medium text-slate-600 transition-colors duration-150 hover:text-slate-900"
              >
                {item.label}
              </Link>
            ))}
            <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
          </div>
          <Link
            href="/login"
            className="-my-2 hidden whitespace-nowrap py-2 font-medium sm:inline-block text-slate-600 transition-colors duration-150 hover:text-slate-900"
          >
            Sign in
          </Link>
          {cta ? (
            <Link
              href="/signup"
              className="whitespace-nowrap rounded-md bg-brand-600 px-4 py-2 font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
            >
              <span className="sm:hidden">Free pilot</span><span className="hidden sm:inline">Start your free pilot</span>
            </Link>
          ) : null}
          <MobileMenu links={[...SITE_NAV, { href: "/login", label: "Sign in" }]} />
        </nav>
      </div>
    </header>
  );
}

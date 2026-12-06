import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/constants";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: `${BRAND.name}: Page not found`,
};

// Branded 404 (audit 2026-12-06, finding 8): one line and one way back,
// per the one-message-one-next-step rule for empty states.
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col bg-white">
      <SiteHeader />
      <section className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col justify-center px-6 py-24 sm:px-8">
        <h1 className="font-display text-[36px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[44px]">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-slate-600">
          The link may be old or mistyped. Everything about Catchline starts from the home page.
        </p>
        <div className="mt-8">
          <Link
            href="/"
            className="inline-block rounded-md bg-brand-600 px-5 py-3 font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
          >
            Go to the home page
          </Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}

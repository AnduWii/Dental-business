import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/constants";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: `Contact · ${BRAND.name}`,
  description: "Ask the Catchline team a question about the pilot, pricing, privacy or phone setup.",
};

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between px-8 py-4">
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold text-brand-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.png" alt="" className="h-8 w-auto" />
            {BRAND.name}
          </Link>
          <Link
            href="/signup"
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-700"
          >
            Start a pilot
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1080px] gap-12 px-8 py-20 md:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h1 className="font-display text-[36px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[44px]">
            Ask us anything
          </h1>
          <p className="mt-5 text-[16px] leading-relaxed text-slate-600">
            Questions about the pilot, pricing, patient privacy or your phone carrier. The people
            who set up your line read every message and reply by email.
          </p>
          <p className="mt-6 text-sm text-slate-500">
            Prefer email? Write to{" "}
            <span className="font-medium text-brand-900">{BRAND.supportEmail}</span>
          </p>
        </div>
        <ContactForm />
      </section>
    </main>
  );
}

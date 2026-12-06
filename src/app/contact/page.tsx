import type { Metadata } from "next";
import { BRAND } from "@/lib/constants";
import { ContactForm } from "@/components/ContactForm";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: `${BRAND.name}: Contact`,
  description: "Ask the Catchline team a question about the pilot, pricing, privacy or phone setup.",
};

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-white">
      <SiteHeader />

      <section className="mx-auto grid max-w-[1080px] gap-12 px-6 py-20 sm:px-8 md:grid-cols-[0.8fr_1.2fr] [&>*]:min-w-0">
        <div>
          <h1 className="font-display text-[36px] leading-[1.1] tracking-[-0.01em] text-brand-900 sm:text-[44px]">
            Ask us anything
          </h1>
          <p className="mt-5 text-[16px] leading-relaxed text-slate-600">
            Questions about the pilot, pricing, privacy for your callers or your phone carrier. The people
            who set up your line read every message and reply by email.
          </p>
          <p className="mt-6 text-sm text-slate-500">
            Prefer email? Write to{" "}
            <span className="font-medium text-brand-900">{BRAND.supportEmail}</span>
          </p>
        </div>
        <ContactForm />
      </section>
      <SiteFooter />
    </main>
  );
}

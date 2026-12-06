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
            Questions about the pilot, pricing, patient privacy or your phone carrier. The people
            who set up your line read every message and reply by email.
          </p>
          <dl className="mt-8 space-y-4 border-t border-slate-200 pt-6 text-[15px]">
            <div>
              <dt className="text-slate-500">Phone</dt>
              <dd className="mt-0.5">
                <a href={BRAND.phoneHref} className="font-medium text-brand-900 underline-offset-4 hover:underline">
                  {BRAND.phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Email</dt>
              <dd className="mt-0.5">
                <a href={`mailto:${BRAND.supportEmail}`} className="font-medium text-brand-900 underline-offset-4 hover:underline">
                  {BRAND.supportEmail}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Based in</dt>
              <dd className="mt-0.5 font-medium text-brand-900">{BRAND.location}</dd>
            </div>
          </dl>
        </div>
        <ContactForm />
      </section>
      <SiteFooter />
    </main>
  );
}

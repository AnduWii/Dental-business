import { AuthForm } from "@/components/AuthForm";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const initialError =
    error === "auth"
      ? "That sign-in link was invalid or expired. Please try again."
      : "";

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <SiteHeader cta={false} />
      <div className="flex flex-1 items-start justify-center px-6 py-16 sm:py-20">
        <AuthForm initialMode="signin" initialError={initialError} />
      </div>
      <SiteFooter />
    </main>
  );
}

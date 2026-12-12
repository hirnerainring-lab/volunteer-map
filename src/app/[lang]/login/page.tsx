import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.login.signIn };
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const locale = lang;
  const dict = dictionaryFor(locale);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight">{dict.login.title}</h1>
      <p className="mb-8 max-w-xl text-slate-600">{dict.login.intro}</p>
      <Suspense fallback={null}>
        <ConfirmNotice
          searchParams={searchParams}
          confirmed={dict.login.confirmReturn}
          expired={dict.login.confirmExpired}
        />
      </Suspense>
      <LoginForm locale={locale} dict={dict.login} />
    </main>
  );
}

async function ConfirmNotice({
  searchParams,
  confirmed,
  expired,
}: {
  searchParams: PageProps<"/[lang]/login">["searchParams"];
  confirmed: string;
  expired: string;
}) {
  const query = await searchParams;
  const error = Array.isArray(query.error) ? query.error[0] : query.error;
  const message = error === "expired" ? expired : error === "auth" ? confirmed : null;
  if (!message) return null;

  return (
    <p className="mb-6 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">{message}</p>
  );
}

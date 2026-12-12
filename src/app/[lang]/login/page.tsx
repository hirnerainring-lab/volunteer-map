import { LoginForm } from "@/components/LoginForm";
import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.login.signIn };
}

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const locale = lang;
  const dict = dictionaryFor(locale);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight">{dict.login.title}</h1>
      <p className="mb-8 max-w-xl text-slate-600">{dict.login.intro}</p>
      <LoginForm locale={locale} dict={dict.login} />
    </main>
  );
}

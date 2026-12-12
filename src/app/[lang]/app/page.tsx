import { InstallPrompt } from "@/components/InstallPrompt";
import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]/app">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.app.title };
}

export default async function AppPage({ params }: PageProps<"/[lang]/app">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = dictionaryFor(lang);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{dict.app.heading}</h1>
        <p className="mt-2 max-w-2xl text-slate-600">{dict.app.intro}</p>
      </div>
      <InstallPrompt dict={dict.app} />
      <section className="space-y-2 text-sm leading-6 text-slate-600">
        <h2 className="text-base font-semibold text-slate-900">{dict.app.canTitle}</h2>
        <ul className="list-disc space-y-1 pl-5">
          {dict.app.can.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}

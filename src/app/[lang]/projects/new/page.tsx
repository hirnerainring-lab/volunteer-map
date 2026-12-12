import { Suspense } from "react";
import { redirect } from "next/navigation";
import { NewProjectForm, type ProjectTitleSuggestion } from "@/components/NewProjectForm";
import { countryNames } from "@/lib/countries";
import { localePath } from "@/lib/i18n/config";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/projects/new">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.newProject.title };
}

export default async function NewProjectPage({ params }: PageProps<"/[lang]/projects/new">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = dictionaryFor(lang);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-semibold tracking-tight">{dict.newProject.title}</h1>
      <p className="mb-6 max-w-xl text-slate-600">{dict.newProject.intro}</p>
      <Suspense fallback={<p className="text-slate-500">{dict.newProject.loading}</p>}>
        <GuardedForm locale={lang} />
      </Suspense>
    </main>
  );
}

async function GuardedForm({ locale }: { locale: Locale }) {
  const dict = dictionaryFor(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
  }

  const { data } = await supabase
    .from("projects")
    .select("id, title, city_or_region, country")
    .order("title");

  return (
    <NewProjectForm
      locale={locale}
      dict={dict.newProject}
      countries={countryNames(locale)}
      suggestions={(data ?? []) as ProjectTitleSuggestion[]}
    />
  );
}

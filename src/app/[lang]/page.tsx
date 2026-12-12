import { Suspense } from "react";
import Link from "next/link";
import { MapPrivacyNote } from "@/components/MapPrivacyNote";
import WorldMapDynamic from "@/components/WorldMapDynamic";
import { applyOwnStay } from "@/lib/dates";
import { hasLocale, localePath, type Locale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import { notFound } from "next/navigation";
import { getProjects, queryProjects } from "@/lib/projects";
import { createClient } from "@/lib/supabase/server";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const locale = lang;
  const dict = dictionaryFor(locale);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            {dict.home.title}
          </h1>
          <p className="mt-1 max-w-2xl text-slate-600">{dict.home.intro}</p>
        </div>
        <Link
          href={localePath(locale, "/projects/new")}
          className="inline-flex items-center justify-center rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          {dict.home.addProject}
        </Link>
      </div>
      <Suspense
        fallback={
          <div className="flex h-[38vh] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 md:h-[70vh]">
            {dict.home.loading}
          </div>
        }
      >
        <MapSection locale={locale} />
      </Suspense>
    </main>
  );
}

async function MapSection({ locale }: { locale: Locale }) {
  const dict = dictionaryFor(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const loaded = user ? await queryProjects(supabase) : await getProjects();
  const stayStart =
    typeof user?.user_metadata?.stay_start === "string" ? user.user_metadata.stay_start : "";
  const stayEnd =
    typeof user?.user_metadata?.stay_end === "string" ? user.user_metadata.stay_end : "";
  const projects = user
    ? applyOwnStay(loaded.projects, user.id, stayStart, stayEnd)
    : loaded.projects;
  const error = loaded.error;

  return (
    <div className="space-y-3">
      {error ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-medium">{dict.home.loadError}</p>
          <p className="mt-1">
            {error.includes("permission denied") ? dict.home.permissionHint : error}
          </p>
          {error.includes("permission denied") ? (
            <p className="mt-2 text-amber-800">
              {dict.home.permissionSql}{" "}
              <code className="rounded bg-white px-1">
                grant select on table public.projects, public.volunteers to anon, authenticated;
              </code>
            </p>
          ) : null}
        </div>
      ) : null}
      {!error && projects.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          {dict.home.empty}
        </p>
      ) : null}
      <MapPrivacyNote
        locale={locale}
        privacy={dict.map.privacy}
        privacyLink={dict.map.privacyLink}
        closeNote={dict.map.closeNote}
      />
      <WorldMapDynamic
        projects={projects}
        locale={locale}
        copy={dict.map}
        loadingLabel={dict.home.mapLoading}
      />
    </div>
  );
}

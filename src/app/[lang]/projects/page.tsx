import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { translateCategory } from "@/lib/categories";
import { hasLocale, localePath, type Locale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

type OwnProject = {
  id: string;
  title: string;
  category: string;
  city_or_region: string;
  country: string;
  created_at: string | null;
  created_by: string | null;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.myProjects.title };
}

export default async function ProjectsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = dictionaryFor(lang);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <Suspense fallback={<p className="text-slate-500">{dict.myProjects.loading}</p>}>
        <OwnProjects locale={lang} />
      </Suspense>
    </main>
  );
}

async function loadJoinedProjectIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
  const withUser = await supabase
    .from("volunteers")
    .select("project_id")
    .or(`user_id.eq.${userId},id.eq.${userId}`);

  if (!withUser.error) {
    return (withUser.data ?? []).map((row) => row.project_id as string);
  }

  const legacy = await supabase.from("volunteers").select("project_id").eq("id", userId);
  return (legacy.data ?? []).map((row) => row.project_id as string);
}

async function OwnProjects({ locale }: { locale: Locale }) {
  const dict = dictionaryFor(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
  }

  const created = await supabase
    .from("projects")
    .select("id, title, category, city_or_region, country, created_at, created_by, hidden")
    .eq("created_by", user.id)
    .order("created_at", { ascending: false });

  const createdRows = created.error?.message.includes("hidden")
    ? await supabase
        .from("projects")
        .select("id, title, category, city_or_region, country, created_at, created_by")
        .eq("created_by", user.id)
        .order("created_at", { ascending: false })
    : created;

  if (createdRows.error) {
    return (
      <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
        {createdRows.error.message.includes("created_by") || createdRows.error.message.includes("schema cache")
          ? dict.myProjects.sql
          : createdRows.error.message}
      </p>
    );
  }

  const projects = [...((createdRows.data ?? []) as OwnProject[])].filter(
    (project) => (project as OwnProject & { hidden?: boolean | null }).hidden !== true,
  );
  const joinedIds = await loadJoinedProjectIds(supabase, user.id);
  const missingIds = joinedIds.filter((id) => !projects.some((project) => project.id === id));

  if (missingIds.length > 0) {
    const older = await supabase
      .from("projects")
      .select("id, title, category, city_or_region, country, created_at, created_by")
      .in("id", missingIds)
      .is("created_by", null);

    if (!older.error) {
      projects.push(
        ...((older.data ?? []) as OwnProject[]).filter(
          (project) => (project as OwnProject & { hidden?: boolean | null }).hidden !== true,
        ),
      );
    }
  }

  projects.sort((left, right) => (right.created_at ?? "").localeCompare(left.created_at ?? ""));

  if (projects.length === 0) {
    redirect(localePath(locale, "/projects/new"));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{dict.myProjects.title}</h1>
        <p className="mt-2 max-w-xl text-slate-600">
          {projects.length === 1 ? dict.myProjects.intro : dict.myProjects.introMany}
        </p>
      </div>
      <ul className="space-y-3">
        {projects.map((project) => {
          const place = [project.city_or_region, project.country].filter(Boolean).join(", ");
          return (
            <li key={project.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                {translateCategory(project.category, locale) || dict.project.fallbackCategory}
              </p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">{project.title}</h2>
              {place ? <p className="mt-1 text-sm text-slate-600">{place}</p> : null}
              <Link
                href={localePath(locale, `/projects/${project.id}`)}
                className="mt-4 inline-flex rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                {dict.myProjects.open}
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        href={localePath(locale, "/projects/new")}
        className="inline-flex rounded-md border border-emerald-600 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
      >
        {dict.myProjects.addAnother}
      </Link>
    </div>
  );
}

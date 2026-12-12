import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JoinProjectForm } from "@/components/JoinProjectForm";
import { applyOwnStay, formatStay } from "@/lib/dates";
import { localePath } from "@/lib/i18n/config";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import { queryProjectById } from "@/lib/projects";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.project.title };
}

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <Suspense fallback={<p className="text-slate-500">…</p>}>
        <ProjectDetail params={params} />
      </Suspense>
    </main>
  );
}

async function ProjectDetail({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { id, lang } = await params;
  if (!hasLocale(lang)) notFound();
  const locale = lang;
  const dict = dictionaryFor(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return (
      <div className="space-y-4">
        <p>
          <Link href={localePath(locale, "/")} className="text-sm text-emerald-700 hover:underline">
            {dict.project.back}
          </Link>
        </p>
        <p className="text-slate-700">{dict.project.detailsLocked}</p>
        <Link
          href={localePath(locale, "/login")}
          className="inline-flex rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          {dict.project.signInForDetails}
        </Link>
      </div>
    );
  }

  const loaded = await queryProjectById(supabase, id);
  const stayStart =
    typeof user?.user_metadata?.stay_start === "string" ? user.user_metadata.stay_start : "";
  const stayEnd =
    typeof user?.user_metadata?.stay_end === "string" ? user.user_metadata.stay_end : "";
  const project = loaded.project
    ? applyOwnStay([loaded.project], user.id, stayStart, stayEnd)[0]
    : loaded.project;
  const error = loaded.error;

  if (error) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        {error}
      </div>
    );
  }

  if (!project) {
    notFound();
  }

  return (
    <article className="space-y-6">
      <p>
        <Link href={localePath(locale, "/")} className="text-sm text-emerald-700 hover:underline">
          {dict.project.back}
        </Link>
      </p>
      <header className="space-y-2">
        <span className="inline-block rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
          {project.category || dict.project.fallbackCategory}
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          {project.title}
        </h1>
        <p className="text-slate-600">
          {project.city_or_region}
          {project.city_or_region && project.country ? ", " : ""}
          {project.country}
        </p>
      </header>
      {project.description ? (
        <p className="whitespace-pre-wrap leading-7 text-slate-700">
          {project.description}
        </p>
      ) : null}
      <p className="text-sm text-slate-500">
        {dict.project.coordinates}: {project.latitude}, {project.longitude}
      </p>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-lg font-semibold">{dict.project.volunteers}</h2>
        {project.volunteers && project.volunteers.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {project.volunteers.map((v) => {
              const stay = formatStay(v.start_date, v.end_date, locale, dict.map);
              return (
                <li key={v.id} className="py-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium text-slate-800">{v.full_name}</span>
                    <span className="text-slate-500">
                      {v.status === "active" ? dict.map.active : dict.map.alumni}
                      {stay ? ` · ${stay}` : ""}
                    </span>
                  </div>
                  {v.contact_public ? (
                    <div className="mt-1 space-y-0.5 text-slate-600">
                      {v.organization ? (
                        <p>
                          {dict.project.organization}: {v.organization}
                        </p>
                      ) : null}
                      {v.email ? (
                        <p>
                          {dict.project.contact}:{" "}
                          <a className="text-emerald-700 hover:underline" href={`mailto:${v.email}`}>
                            {v.email}
                          </a>
                        </p>
                      ) : null}
                      {v.phone ? (
                        <p>
                          {dict.project.phone}: {v.phone}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">{dict.project.empty}</p>
        )}
        <JoinSection projectId={project.id} locale={locale} />
      </section>
    </article>
  );
}

async function JoinSection({
  projectId,
  locale,
}: {
  projectId: string;
  locale: Locale;
}) {
  const dict = dictionaryFor(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <p className="mt-4 text-sm text-slate-600">
        <Link href={localePath(locale, "/login")} className="font-medium text-emerald-700 hover:underline">
          {dict.project.signInBefore}
        </Link>
        {dict.project.signInAfter}
      </p>
    );
  }

  const { data: existing } = await supabase
    .from("volunteers")
    .select("id")
    .eq("id", user.id)
    .eq("project_id", projectId)
    .maybeSingle();

  if (existing) {
    return (
      <p className="mt-4 text-sm text-emerald-800">{dict.project.alreadyJoined}</p>
    );
  }

  return <JoinProjectForm projectId={projectId} locale={locale} dict={dict.project} />;
}

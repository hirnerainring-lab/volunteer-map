import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmStayForm } from "@/components/ConfirmStayForm";
import { JoinProjectForm } from "@/components/JoinProjectForm";
import { ReportForm } from "@/components/ReportForm";
import { StartChatForm } from "@/components/StartChatForm";
import { volunteerAccountId } from "@/lib/chat";
import { LeaveProjectForm } from "@/components/LeaveProjectForm";
import { ReviewForm } from "@/components/ReviewForm";
import { ReviewList } from "@/components/ReviewList";
import { formatStay } from "@/lib/dates";
import { StayPeriodForm } from "@/components/StayPeriodForm";
import { translateCategory } from "@/lib/categories";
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
  const project = loaded.project;
  const error = loaded.error;
  const reviewsError = loaded.reviewsError;
  const viewerOrg =
    typeof user.user_metadata?.organization === "string"
      ? user.user_metadata.organization.trim().toLowerCase()
      : "";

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
          {translateCategory(project.category, locale) || dict.project.fallbackCategory}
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
      <ReportForm
        targetType="project"
        targetId={project.id}
        locale={locale}
        dict={dict.safety}
      />

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-lg font-semibold">{dict.project.volunteers}</h2>
        {project.volunteers && project.volunteers.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {project.volunteers.map((v) => {
              const stay = formatStay(v.start_date, v.end_date, locale, dict.map);
              const accountId = volunteerAccountId(v);
              const volunteerOrg = (v.organization ?? "").trim().toLowerCase();
              const viewerIsMember = (project.volunteers ?? []).some(
                (volunteer) => volunteerAccountId(volunteer) === user.id,
              );
              const canConfirm =
                accountId !== user.id &&
                (project.created_by === user.id ||
                  (!project.created_by && viewerIsMember) ||
                  (viewerOrg !== "" && volunteerOrg !== "" && viewerOrg === volunteerOrg));
              return (
                <li key={v.id} className="py-3 text-sm">
                  {accountId !== user.id ? (
                    <StartChatForm
                      recipientId={volunteerAccountId(v)}
                      locale={locale}
                      label={`${dict.chat.write}: ${v.full_name}`}
                    >
                      <span className="font-medium text-slate-800">{v.full_name}</span>
                      <span className="text-slate-500">
                        {v.status === "active" ? dict.map.active : dict.map.alumni}
                        {stay ? ` · ${stay}` : ""}
                      </span>
                    </StartChatForm>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-medium text-slate-800">{v.full_name}</span>
                      <span className="text-slate-500">
                        {v.status === "active" ? dict.map.active : dict.map.alumni}
                        {stay ? ` · ${stay}` : ""}
                      </span>
                    </div>
                  )}
                  <p className="mt-1 text-slate-600">
                    {v.confirmed_at ? dict.safety.stayConfirmed : dict.safety.stayOwn}
                  </p>
                  {canConfirm ? (
                    <ConfirmStayForm
                      volunteerId={v.id}
                      projectId={project.id}
                      locale={locale}
                      confirmed={Boolean(v.confirmed_at)}
                      confirmLabel={dict.safety.confirmStay}
                      revokeLabel={dict.safety.revokeStay}
                    />
                  ) : null}
                  {accountId !== user.id ? (
                    <div className="mt-2">
                      <ReportForm
                        targetType="volunteer"
                        targetId={v.id}
                        locale={locale}
                        dict={dict.safety}
                      />
                    </div>
                  ) : null}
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
        <JoinSection
          projectId={project.id}
          projectTitle={project.title}
          place={[project.city_or_region, project.country].filter(Boolean).join(", ")}
          locale={locale}
        />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">{dict.project.reviews}</h2>
        {project.ratingCount ? (
          <p className="mt-1 text-sm text-slate-600">
            {dict.project.reviewAverage}: {project.ratingAverage?.toFixed(1)} ·{" "}
            {project.ratingCount}{" "}
            {project.ratingCount === 1 ? dict.project.reviewCountOne : dict.project.reviewCount}
          </p>
        ) : null}
        {reviewsError ? (
          <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {dict.project.reviewSql}
          </p>
        ) : (
          <div className="mt-3">
            <ReviewList
              reviews={project.reviews ?? []}
              locale={locale}
              dict={dict.project}
              safety={dict.safety}
              viewerId={user.id}
            />
          </div>
        )}
        <ReviewSection
          projectId={project.id}
          locale={locale}
          existing={
            (project.reviews ?? []).find((review) => review.user_id === user.id) ?? null
          }
          canReview={(project.volunteers ?? []).some(
            (volunteer) => volunteer.user_id === user.id || volunteer.id === user.id,
          )}
          unavailable={Boolean(reviewsError)}
        />
      </section>
    </article>
  );
}

async function JoinSection({
  projectId,
  projectTitle,
  place,
  locale,
}: {
  projectId: string;
  projectTitle: string;
  place: string;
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

  const memberships = await loadOwnMemberships(supabase, user.id);
  const existing = memberships.find((membership) => membership.project_id === projectId);

  if (existing) {
    return (
      <div className="mt-4 space-y-4">
        <LeaveProjectForm projectId={projectId} locale={locale} dict={dict.project} />
        <StayPeriodForm
          projectId={projectId}
          locale={locale}
          dict={dict.project}
          stayStart={existing.start_date ?? ""}
          stayEnd={existing.end_date ?? ""}
        />
      </div>
    );
  }

  const otherProjectIds = memberships
    .map((membership) => membership.project_id)
    .filter((id) => id !== projectId);
  let currentProject = "";
  if (otherProjectIds.length > 0) {
    const { data: current } = await supabase
      .from("projects")
      .select("title")
      .in("id", otherProjectIds);
    currentProject = (current ?? []).map((project) => project.title).filter(Boolean).join(", ");
  }

  const fullName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
    user.email?.split("@")[0] ||
    dict.project.volunteerFallback;
  const stayStart =
    typeof user.user_metadata?.stay_start === "string" ? user.user_metadata.stay_start : "";
  const stayEnd =
    typeof user.user_metadata?.stay_end === "string" ? user.user_metadata.stay_end : "";

  return (
    <JoinProjectForm
      projectId={projectId}
      locale={locale}
      dict={dict.project}
      projectTitle={projectTitle}
      place={place}
      fullName={fullName}
      activeLabel={dict.map.active}
      alumniLabel={dict.map.alumni}
      stayStart={stayStart}
      stayEnd={stayEnd}
      contactPublic={user.user_metadata?.publish_contact === true}
      currentProject={currentProject}
    />
  );
}

async function loadOwnMemberships(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
  const withUser = await supabase
    .from("volunteers")
    .select("id, project_id, user_id, start_date, end_date")
    .or(`user_id.eq.${userId},id.eq.${userId}`);

  if (!withUser.error) {
    return (withUser.data ?? []) as Array<{
      id: string;
      project_id: string;
      user_id: string | null;
      start_date: string | null;
      end_date: string | null;
    }>;
  }

  const legacy = await supabase
    .from("volunteers")
    .select("id, project_id, start_date, end_date")
    .eq("id", userId);

  return ((legacy.data ?? []) as Array<{
    id: string;
    project_id: string;
    start_date: string | null;
    end_date: string | null;
  }>).map((membership) => ({ ...membership, user_id: null }));
}

async function ReviewSection({
  projectId,
  locale,
  existing,
  canReview,
  unavailable,
}: {
  projectId: string;
  locale: Locale;
  existing: { id: string; project_id: string; user_id: string; rating: number; comment: string; created_at: string } | null;
  canReview: boolean;
  unavailable: boolean;
}) {
  const dict = dictionaryFor(locale);
  if (unavailable) return null;
  if (!canReview) {
    return <p className="mt-4 text-sm text-slate-600">{dict.project.reviewNeedJoin}</p>;
  }

  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-800">{dict.project.yourReview}</h3>
      <ReviewForm
        projectId={projectId}
        locale={locale}
        dict={dict.project}
        existing={existing}
      />
    </div>
  );
}

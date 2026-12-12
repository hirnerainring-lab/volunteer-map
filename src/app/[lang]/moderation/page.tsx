import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ModerationActions } from "@/components/ModerationActions";
import { legal } from "@/lib/legal";
import { hasLocale, localePath, type Locale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

type ReportRow = {
  id: string;
  target_type: string;
  target_id: string;
  reason: string;
  details: string;
  created_at: string;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.safety.moderationTitle };
}

export default function ModerationPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <Suspense fallback={<p className="text-slate-500">…</p>}>
        <ModerationContent params={params} />
      </Suspense>
    </main>
  );
}

async function ModerationContent({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const locale: Locale = lang;
  const dict = dictionaryFor(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(localePath(locale, "/login"));
  if ((user.email ?? "").toLowerCase() !== legal.email) notFound();

  const { data, error } = await supabase
    .from("content_reports")
    .select("id, target_type, target_id, reason, details, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: false });

  if (error) {
    return <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">{dict.safety.sql}</p>;
  }

  const reports = (data ?? []) as ReportRow[];
  const reasonLabel: Record<string, string> = {
    false: dict.safety.reasonFalse,
    abuse: dict.safety.reasonAbuse,
    spam: dict.safety.reasonSpam,
    privacy: dict.safety.reasonPrivacy,
    other: dict.safety.reasonOther,
  };

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">{dict.safety.moderationTitle}</h1>
      <p className="text-slate-600">{dict.safety.moderationIntro}</p>
      {reports.length === 0 ? (
        <p className="text-sm text-slate-600">{dict.safety.noReports}</p>
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => (
            <li key={report.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="font-medium text-slate-900">
                {dict.safety.targetLabel}: {report.target_type}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {reasonLabel[report.reason] ?? report.reason}
              </p>
              {report.details ? (
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{report.details}</p>
              ) : null}
              <ModerationActions
                reportId={report.id}
                targetType={report.target_type}
                targetId={report.target_id}
                locale={locale}
                labels={{
                  close: dict.safety.closeReport,
                  hideProject: dict.safety.hideProject,
                  hideReview: dict.safety.hideReview,
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

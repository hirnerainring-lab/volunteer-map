import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { UnblockUserForm } from "@/components/BlockUserForm";
import { ProfileForm } from "@/components/ProfileForm";
import { loadVolunteerNames } from "@/lib/chat";
import { legal } from "@/lib/legal";
import { statusFromStay } from "@/lib/dates";
import { localePath } from "@/lib/i18n/config";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/profile">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.profile.title };
}

export default async function ProfilePage({ params }: PageProps<"/[lang]/profile">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = dictionaryFor(lang);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">{dict.profile.title}</h1>
      <Suspense fallback={<p className="text-slate-500">{dict.profile.loading}</p>}>
        <ProfileContent locale={lang} />
      </Suspense>
    </main>
  );
}

async function ProfileContent({ locale }: { locale: Locale }) {
  const dict = dictionaryFor(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
  }

  const metadata = user.user_metadata ?? {};
  const text = (value: unknown) => (typeof value === "string" ? value : "");

  const blocks = await supabase
    .from("user_blocks")
    .select("blocked_id")
    .eq("blocker_id", user.id);
  const blockedIds = ((blocks.data ?? []) as Array<{ blocked_id: string }>).map((row) => row.blocked_id);
  const names = blockedIds.length > 0 ? await loadVolunteerNames(supabase, blockedIds) : new Map<string, string>();
  const operator = (user.email ?? "").toLowerCase() === legal.email;

  return (
    <div className="space-y-8">
      <ProfileForm
        email={user.email ?? ""}
        locale={locale}
        dict={dict.profile}
        profile={{
          id: user.id,
          full_name: text(metadata.full_name),
          status: statusFromStay(text(metadata.stay_start), text(metadata.stay_end)),
          stay_start: text(metadata.stay_start),
          stay_end: text(metadata.stay_end),
          phone: text(metadata.phone),
          contact_email: text(metadata.contact_email) || user.email || "",
          organization: text(metadata.organization),
          publish_contact: metadata.publish_contact === true,
        }}
      />
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">{dict.safety.blockedTitle}</h2>
        {blocks.error ? (
          <p className="mt-2 text-sm text-amber-900">{dict.safety.sql}</p>
        ) : blockedIds.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">{dict.safety.blockedEmpty}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {blockedIds.map((blockedId) => (
              <li key={blockedId} className="flex items-center justify-between gap-3 text-sm">
                <span>{names.get(blockedId) || dict.project.volunteerFallback}</span>
                <UnblockUserForm blockedId={blockedId} locale={locale} label={dict.safety.unblock} />
              </li>
            ))}
          </ul>
        )}
      </section>
      {operator ? (
        <p>
          <Link href={localePath(locale, "/moderation")} className="text-sm font-medium text-emerald-700 hover:underline">
            {dict.safety.moderationTitle}
          </Link>
        </p>
      ) : null}
    </div>
  );
}

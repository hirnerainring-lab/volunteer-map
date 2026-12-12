import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/ProfileForm";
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

  return (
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
  );
}

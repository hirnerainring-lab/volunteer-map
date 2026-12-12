import { LegalPage } from "@/components/LegalPage";
import { LegalSections } from "@/components/LegalSections";
import { hasLocale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]/nutzungsbedingungen">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.legal.termsTitle };
}

export default async function TermsPage({ params }: PageProps<"/[lang]/nutzungsbedingungen">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");

  return (
    <LegalPage title={dict.legal.termsTitle}>
      <LegalSections sections={dict.legal.termsSections} />
      <p className="text-slate-500">
        {dict.legal.asOf}: {dict.legal.updated}
      </p>
    </LegalPage>
  );
}

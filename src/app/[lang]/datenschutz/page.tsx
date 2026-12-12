import { LegalPage } from "@/components/LegalPage";
import { LegalSections } from "@/components/LegalSections";
import { hasLocale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]/datenschutz">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.footer.privacy };
}

export default async function DatenschutzPage({ params }: PageProps<"/[lang]/datenschutz">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");

  return (
    <LegalPage title={dict.legal.privacyTitle}>
      <LegalSections sections={dict.legal.privacySections} />
      <p className="text-slate-500">
        {dict.legal.asOf}: {dict.legal.updated}
      </p>
    </LegalPage>
  );
}

import { LegalPage } from "@/components/LegalPage";
import { hasLocale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import { legal } from "@/lib/legal";

export async function generateMetadata({ params }: PageProps<"/[lang]/barrierefreiheit">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.footer.accessibility };
}

export default async function AccessibilityPage({ params }: PageProps<"/[lang]/barrierefreiheit">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  const [before, after = ""] = dict.legal.accessibilityReportBody.split(legal.email);

  return (
    <LegalPage title={dict.legal.accessibilityTitle}>
      <p>{dict.legal.accessibilityIntro}</p>
      <section>
        <h2 className="text-lg font-semibold text-slate-900">{dict.legal.accessibilityStatus}</h2>
        <p className="mt-2">{dict.legal.accessibilityStatusBody}</p>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-slate-900">{dict.legal.accessibilityReport}</h2>
        <p className="mt-2">
          {before}
          <a className="text-emerald-700 hover:underline" href={`mailto:${legal.email}`}>
            {legal.email}
          </a>
          {after}
        </p>
      </section>
      <p className="text-slate-500">
        {dict.legal.asOf}: {dict.legal.updated}
      </p>
    </LegalPage>
  );
}

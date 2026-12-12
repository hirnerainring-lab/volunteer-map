import { LegalPage } from "@/components/LegalPage";
import { hasLocale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import { legal } from "@/lib/legal";

export async function generateMetadata({ params }: PageProps<"/[lang]/impressum">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.legal.imprintTitle };
}

export default async function ImpressumPage({ params }: PageProps<"/[lang]/impressum">) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");

  return (
    <LegalPage title={dict.legal.imprintTitle}>
      <section>
        <h2 className="text-lg font-semibold text-slate-900">{dict.legal.imprintHeading}</h2>
        <p className="mt-2">
          {legal.operatorName}
          <br />
          {legal.addressLines.map((line) => (
            <span key={line}>
              {line}
              <br />
            </span>
          ))}
          {dict.legal.country}
        </p>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-slate-900">{dict.legal.contact}</h2>
        <p className="mt-2">
          {dict.legal.email}:{" "}
          <a className="text-emerald-700 hover:underline" href={`mailto:${legal.email}`}>
            {legal.email}
          </a>
        </p>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-slate-900">{dict.legal.responsible}</h2>
        <p className="mt-2">{legal.operatorName}</p>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-slate-900">{dict.legal.liabilityContent}</h2>
        <p className="mt-2">{dict.legal.liabilityContentBody}</p>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-slate-900">{dict.legal.liabilityLinks}</h2>
        <p className="mt-2">{dict.legal.liabilityLinksBody}</p>
      </section>
      <p className="text-slate-500">
        {dict.legal.asOf}: {dict.legal.updated}
      </p>
    </LegalPage>
  );
}

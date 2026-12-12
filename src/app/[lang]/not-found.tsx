import Link from "next/link";
import { localePath } from "@/lib/i18n/config";
import { dictionaryFor, localeFromRequest } from "@/lib/i18n/get-dictionary";

export default async function NotFound() {
  const locale = await localeFromRequest();
  const dict = dictionaryFor(locale);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold">{dict.notFound.title}</h1>
      <p className="text-slate-600">{dict.notFound.body}</p>
      <Link
        href={localePath(locale, "/")}
        className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
      >
        {dict.notFound.back}
      </Link>
    </main>
  );
}

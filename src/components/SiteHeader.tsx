import { Suspense } from "react";
import Link from "next/link";
import { AuthNav } from "@/components/AuthNav";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export function SiteHeader({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href={localePath(locale, "/")} className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
            VM
          </span>
          <span className="font-semibold tracking-tight text-slate-900">
            Volunteer Map
          </span>
        </Link>
        <nav className="flex items-center gap-2 text-sm sm:gap-3">
          <Link
            href={localePath(locale, "/")}
            className="hidden rounded-md px-2 py-1 text-slate-600 hover:text-slate-900 md:inline"
          >
            {dict.nav.map}
          </Link>
          <Link
            href={localePath(locale, "/projects")}
            className="hidden rounded-md px-2 py-1 text-slate-600 hover:text-slate-900 md:inline"
          >
            {dict.nav.myProject}
          </Link>
          <Link
            href={localePath(locale, "/messages")}
            className="rounded-md px-2 py-1 text-slate-600 hover:text-slate-900"
          >
            {dict.nav.chat}
          </Link>
          <Link
            href={localePath(locale, "/app")}
            className="hidden rounded-md px-2 py-1 text-slate-600 hover:text-slate-900 md:inline"
          >
            {dict.nav.app}
          </Link>
          <Suspense
            fallback={
              <span className="rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-400">
                {dict.nav.language}
              </span>
            }
          >
            <LanguageSwitcher locale={locale} label={dict.nav.language} />
          </Suspense>
          <Suspense
            fallback={
              <span className="rounded-md px-3 py-1.5 text-slate-400">…</span>
            }
          >
            <AuthNav locale={locale} dict={dict} />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  hasLocale,
  localeCookie,
  localeNames,
  locales,
  stripLocale,
  type Locale,
} from "@/lib/i18n/config";

export function LanguageSwitcher({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={locale}
        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-800"
        onChange={(event) => {
          const next = event.target.value;
          if (!hasLocale(next)) return;
          document.cookie = `${localeCookie}=${next}; path=/; samesite=lax`;
          const rest = stripLocale(pathname);
          router.push(rest === "/" ? `/${next}` : `/${next}${rest}`);
        }}
      >
        {locales.map((item) => (
          <option key={item} value={item}>
            {localeNames[item]}
          </option>
        ))}
      </select>
    </label>
  );
}

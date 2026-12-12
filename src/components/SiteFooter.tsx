import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export function SiteFooter({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const links = [
    { href: "/app", label: dict.nav.app },
    { href: "/impressum", label: dict.footer.imprint },
    { href: "/datenschutz", label: dict.footer.privacy },
    { href: "/nutzungsbedingungen", label: dict.footer.terms },
    { href: "/barrierefreiheit", label: dict.footer.accessibility },
  ];

  return (
    <footer data-site-footer className="mt-auto border-t border-slate-200 bg-white pb-16 md:pb-0">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <p>{dict.footer.note}</p>
        <nav className="flex flex-wrap gap-x-4 gap-y-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={localePath(locale, link.href)}
              className="hover:text-slate-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

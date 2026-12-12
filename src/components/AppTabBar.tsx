"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath, stripLocale, type Locale } from "@/lib/i18n/config";

export function AppTabBar({
  locale,
  labels,
}: {
  locale: Locale;
  labels: {
    map: string;
    project: string;
    chat: string;
    profile: string;
    app: string;
    appNav: string;
  };
}) {
  const pathname = stripLocale(usePathname());
  const tabs = [
    { href: "/", label: labels.map },
    { href: "/projects", label: labels.project },
    { href: "/messages", label: labels.chat },
    { href: "/profile", label: labels.profile },
    { href: "/app", label: labels.app },
  ];

  return (
    <nav
      data-app-tabbar
      aria-label={labels.appNav}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const active =
            tab.href === "/"
              ? pathname === "/"
              : tab.href === "/projects"
                ? pathname === "/projects" || pathname.startsWith("/projects/")
                : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href}>
              <Link
                href={localePath(locale, tab.href)}
                className={`flex min-h-14 items-center justify-center text-sm font-medium ${
                  active ? "text-emerald-700" : "text-slate-500"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

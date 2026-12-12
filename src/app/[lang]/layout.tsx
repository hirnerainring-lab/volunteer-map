import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { AppTabBar } from "@/components/AppTabBar";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { hasLocale, locales } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#059669",
  viewportFit: "cover",
};

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");

  return {
    title: {
      default: "Volunteer Map",
      template: "%s · Volunteer Map",
    },
    description: dict.meta.description,
    applicationName: "Volunteer Map",
    appleWebApp: {
      capable: true,
      title: "Volunteer Map",
      statusBarStyle: "default",
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = dictionaryFor(lang);

  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 font-sans text-slate-900">
        <ServiceWorkerRegister />
        <SiteHeader locale={lang} dict={dict} />
        <div data-app-main className="flex flex-1 flex-col">{children}</div>
        <SiteFooter locale={lang} dict={dict} />
        <Suspense fallback={null}>
          <AppTabBar
            locale={lang}
            labels={{
              map: dict.nav.map,
              project: dict.nav.project,
              chat: dict.nav.chat,
              profile: dict.nav.profile,
              app: dict.nav.app,
              appNav: dict.nav.appNav,
            }}
          />
        </Suspense>
      </body>
    </html>
  );
}

"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Project } from "@/lib/types";

const WorldMap = dynamic(() => import("./WorldMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[38vh] w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-500 md:h-[70vh]">
      …
    </div>
  ),
});

export default function WorldMapDynamic({
  projects,
  locale,
  copy,
  loadingLabel,
  detailsVisible,
}: {
  projects: Project[];
  locale: Locale;
  copy: Dictionary["map"];
  loadingLabel: string;
  detailsVisible: boolean;
}) {
  return (
    <div>
      <span className="sr-only">{loadingLabel}</span>
      <WorldMap
        projects={projects}
        locale={locale}
        copy={copy}
        detailsVisible={detailsVisible}
      />
    </div>
  );
}

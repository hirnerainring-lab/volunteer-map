"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n/config";

const STORAGE_KEY = "volunteer-map-privacy-note";

export function MapPrivacyNote({
  locale,
  privacy,
  privacyLink,
  closeNote,
}: {
  locale: Locale;
  privacy: string;
  privacyLink: string;
  closeNote: string;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(window.localStorage.getItem(STORAGE_KEY) !== "seen");
  }, []);

  if (!visible) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
      <p>
        {privacy}{" "}
        <Link href={localePath(locale, "/datenschutz")} className="text-emerald-700 hover:underline">
          {privacyLink}
        </Link>
        .
      </p>
      <button
        type="button"
        className="mt-2 text-emerald-700 hover:underline"
        onClick={() => {
          window.localStorage.setItem(STORAGE_KEY, "seen");
          setVisible(false);
        }}
      >
        {closeNote}
      </button>
    </div>
  );
}

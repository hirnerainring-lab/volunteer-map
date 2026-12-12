"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n/config";

export function ChatChrome() {
  const pathname = stripLocale(usePathname());

  useEffect(() => {
    document.body.dataset.chat = pathname.startsWith("/messages/") ? "thread" : "inbox";
    return () => {
      delete document.body.dataset.chat;
    };
  }, [pathname]);

  return null;
}

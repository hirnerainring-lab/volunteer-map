"use client";

import type { ReactNode } from "react";
import { useActionState } from "react";
import { startChat, type ChatState } from "@/lib/actions/chat";
import type { Locale } from "@/lib/i18n/config";

export function StartChatForm({
  recipientId,
  locale,
  label,
  children,
}: {
  recipientId: string;
  locale: Locale;
  label: string;
  children: ReactNode;
}) {
  const [state, action, pending] = useActionState(startChat, null as ChatState);

  return (
    <form action={action}>
      <input type="hidden" name="recipient_id" value={recipientId} />
      <input type="hidden" name="lang" value={locale} />
      <button
        type="submit"
        disabled={pending}
        aria-label={label}
        className="flex w-full items-center justify-between gap-3 rounded-md py-1 text-left hover:bg-slate-50 disabled:opacity-60"
      >
        {children}
      </button>
      {state?.error ? <p className="mt-1 text-sm text-red-700">{state.error}</p> : null}
    </form>
  );
}

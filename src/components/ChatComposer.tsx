"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendChatMessage, type ChatState } from "@/lib/actions/chat";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

function resize(field: HTMLTextAreaElement) {
  field.style.height = "auto";
  field.style.height = `${Math.min(field.scrollHeight, 120)}px`;
}

export function ChatComposer({
  threadId,
  locale,
  dict,
}: {
  threadId: string;
  locale: Locale;
  dict: Dictionary["chat"];
}) {
  const [state, action, pending] = useActionState(sendChatMessage, null as ChatState);
  const formRef = useRef<HTMLFormElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!state?.message) return;
    formRef.current?.reset();
    if (fieldRef.current) {
      fieldRef.current.style.height = "auto";
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={action}
      className="border-t border-slate-200 bg-[#f0f2f5] px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <input type="hidden" name="thread_id" value={threadId} />
      <input type="hidden" name="lang" value={locale} />
      {state?.error ? (
        <p className="mb-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      ) : null}
      <div className="flex items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">{dict.messageLabel}</span>
          <textarea
            ref={fieldRef}
            name="body"
            required
            maxLength={2000}
            rows={1}
            placeholder={dict.placeholder}
            onInput={(event) => resize(event.currentTarget)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }}
            className="max-h-[120px] min-h-11 w-full resize-none rounded-3xl bg-white px-4 py-2.5 text-sm outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          aria-label={pending ? dict.sending : dict.send}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            <path
              fill="currentColor"
              d="M3.4 20.6 21 12 3.4 3.4l.1 6.7L15 12 3.5 13.9z"
            />
          </svg>
        </button>
      </div>
    </form>
  );
}

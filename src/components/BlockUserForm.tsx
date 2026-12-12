"use client";

import { useActionState } from "react";
import { blockUser, unblockUser, type SafetyState } from "@/lib/actions/safety";
import type { Locale } from "@/lib/i18n/config";

export function BlockUserForm({
  blockedId,
  locale,
  label,
}: {
  blockedId: string;
  locale: Locale;
  label: string;
}) {
  const [state, action, pending] = useActionState(blockUser, null as SafetyState);

  return (
    <form action={action}>
      <input type="hidden" name="blocked_id" value={blockedId} />
      <input type="hidden" name="lang" value={locale} />
      <button
        type="submit"
        disabled={pending}
        className="text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-60"
      >
        {label}
      </button>
      {state?.error ? <p className="mt-1 text-sm text-red-700">{state.error}</p> : null}
    </form>
  );
}

export function UnblockUserForm({
  blockedId,
  locale,
  label,
}: {
  blockedId: string;
  locale: Locale;
  label: string;
}) {
  const [state, action, pending] = useActionState(unblockUser, null as SafetyState);

  return (
    <form action={action}>
      <input type="hidden" name="blocked_id" value={blockedId} />
      <input type="hidden" name="lang" value={locale} />
      <button
        type="submit"
        disabled={pending}
        className="text-sm font-medium text-emerald-700 hover:underline disabled:opacity-60"
      >
        {label}
      </button>
      {state?.error ? <p className="mt-1 text-sm text-red-700">{state.error}</p> : null}
      {state?.message ? <p className="mt-1 text-sm text-emerald-700">{state.message}</p> : null}
    </form>
  );
}

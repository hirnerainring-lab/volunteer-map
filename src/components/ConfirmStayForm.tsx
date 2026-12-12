"use client";

import { useActionState } from "react";
import { confirmStay, type SafetyState } from "@/lib/actions/safety";
import type { Locale } from "@/lib/i18n/config";

export function ConfirmStayForm({
  volunteerId,
  projectId,
  locale,
  confirmed,
  confirmLabel,
  revokeLabel,
}: {
  volunteerId: string;
  projectId: string;
  locale: Locale;
  confirmed: boolean;
  confirmLabel: string;
  revokeLabel: string;
}) {
  const [state, action, pending] = useActionState(confirmStay, null as SafetyState);

  return (
    <form action={action} className="mt-2">
      <input type="hidden" name="volunteer_id" value={volunteerId} />
      <input type="hidden" name="project_id" value={projectId} />
      <input type="hidden" name="confirmed" value={confirmed ? "false" : "true"} />
      <input type="hidden" name="lang" value={locale} />
      <button
        type="submit"
        disabled={pending}
        className="text-sm font-medium text-emerald-700 hover:underline disabled:opacity-60"
      >
        {confirmed ? revokeLabel : confirmLabel}
      </button>
      {state?.error ? <p className="mt-1 text-sm text-red-700">{state.error}</p> : null}
      {state?.message ? <p className="mt-1 text-sm text-emerald-700">{state.message}</p> : null}
    </form>
  );
}

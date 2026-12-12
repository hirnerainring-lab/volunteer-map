"use client";

import { useActionState, useState } from "react";
import { submitReport, type SafetyState } from "@/lib/actions/safety";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export function ReportForm({
  targetType,
  targetId,
  locale,
  dict,
}: {
  targetType: "project" | "review" | "message" | "volunteer";
  targetId: string;
  locale: Locale;
  dict: Dictionary["safety"];
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(submitReport, null as SafetyState);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        {dict.report}
      </button>
    );
  }

  return (
    <form action={action} className="mt-2 w-full space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <input type="hidden" name="target_type" value={targetType} />
      <input type="hidden" name="target_id" value={targetId} />
      <input type="hidden" name="lang" value={locale} />
      <label className="block text-sm">
        <span className="mb-1 block text-slate-700">{dict.reason}</span>
        <select
          name="reason"
          required
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
          defaultValue=""
        >
          <option value="" disabled>
            {dict.reasonChoose}
          </option>
          <option value="false">{dict.reasonFalse}</option>
          <option value="abuse">{dict.reasonAbuse}</option>
          <option value="spam">{dict.reasonSpam}</option>
          <option value="privacy">{dict.reasonPrivacy}</option>
          <option value="other">{dict.reasonOther}</option>
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-slate-700">{dict.details}</span>
        <textarea
          name="details"
          maxLength={500}
          rows={2}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
        />
      </label>
      {state?.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
      {state?.message ? <p className="text-sm text-emerald-700">{state.message}</p> : null}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {dict.sendReport}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-slate-600">
          {dict.cancel}
        </button>
      </div>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { leaveProject, type LeaveState } from "@/lib/actions/projects";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export function LeaveProjectForm({
  projectId,
  locale,
  dict,
}: {
  projectId: string;
  locale: Locale;
  dict: Dictionary["project"];
}) {
  const [state, action, pending] = useActionState(leaveProject, null as LeaveState);
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <div className="mt-4 space-y-2">
        <p className="text-sm text-emerald-800">{dict.alreadyJoined}</p>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {dict.leave}
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <input type="hidden" name="project_id" value={projectId} />
      <input type="hidden" name="lang" value={locale} />
      <p className="text-sm text-slate-700">{dict.leaveConfirm}</p>
      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="confirmed" value="yes" required className="mt-1" />
        <span>{dict.leaveCheck}</span>
      </label>
      {state?.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {pending ? dict.leaving : dict.leave}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white"
        >
          {dict.confirmCancel}
        </button>
      </div>
    </form>
  );
}

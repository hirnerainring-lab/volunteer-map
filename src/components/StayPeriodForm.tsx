"use client";

import { useActionState } from "react";
import { updateProjectStay, type StayState } from "@/lib/actions/projects";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export function StayPeriodForm({
  projectId,
  locale,
  dict,
  stayStart,
  stayEnd,
}: {
  projectId: string;
  locale: Locale;
  dict: Dictionary["project"];
  stayStart: string;
  stayEnd: string;
}) {
  const [state, action, pending] = useActionState(updateProjectStay, null as StayState);

  return (
    <form action={action} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <input type="hidden" name="project_id" value={projectId} />
      <input type="hidden" name="lang" value={locale} />
      <h3 className="text-sm font-semibold text-slate-900">{dict.stayTitle}</h3>
      <p className="text-sm text-slate-600">{dict.stayIndependent}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{dict.stayFrom}</span>
          <input
            type="date"
            name="stay_start"
            required
            defaultValue={stayStart}
            className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{dict.stayTo}</span>
          <input
            type="date"
            name="stay_end"
            required
            defaultValue={stayEnd}
            className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
      </div>
      {state?.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      ) : null}
      {state?.message ? (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{state.message}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? dict.staySaving : dict.staySave}
      </button>
    </form>
  );
}

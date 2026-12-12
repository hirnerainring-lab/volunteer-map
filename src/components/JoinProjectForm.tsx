"use client";

import { useActionState } from "react";
import { joinProject, type JoinState } from "@/lib/actions/projects";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export function JoinProjectForm({
  projectId,
  locale,
  dict,
}: {
  projectId: string;
  locale: Locale;
  dict: Dictionary["project"];
}) {
  const [state, action, pending] = useActionState(joinProject, null as JoinState);

  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="project_id" value={projectId} />
      <input type="hidden" name="lang" value={locale} />
      {state?.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      ) : null}
      {state?.message ? (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? dict.joining : dict.join}
      </button>
    </form>
  );
}

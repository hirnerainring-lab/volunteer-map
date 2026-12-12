"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { joinProject, type JoinState } from "@/lib/actions/projects";
import { statusFromStay } from "@/lib/dates";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export function JoinProjectForm({
  projectId,
  locale,
  dict,
  projectTitle,
  place,
  fullName,
  activeLabel,
  alumniLabel,
  stayStart,
  stayEnd,
  contactPublic,
  currentProject,
}: {
  projectId: string;
  locale: Locale;
  dict: Dictionary["project"];
  projectTitle: string;
  place: string;
  fullName: string;
  activeLabel: string;
  alumniLabel: string;
  stayStart: string;
  stayEnd: string;
  contactPublic: boolean;
  currentProject?: string;
}) {
  const [state, action, pending] = useActionState(joinProject, null as JoinState);
  const [confirming, setConfirming] = useState(false);
  const [periodStart, setPeriodStart] = useState(stayStart);
  const [periodEnd, setPeriodEnd] = useState(stayEnd);
  const statusLabel =
    statusFromStay(periodStart, periodEnd) === "alumni" ? alumniLabel : activeLabel;

  if (!confirming) {
    return (
      <div className="mt-4">
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          {dict.join}
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <input type="hidden" name="project_id" value={projectId} />
      <input type="hidden" name="lang" value={locale} />
      <h3 className="text-sm font-semibold text-slate-900">{dict.confirmTitle}</h3>
      <p className="text-sm text-slate-600">{dict.confirmIntro}</p>
      {currentProject ? (
        <p className="text-sm text-slate-700">
          {dict.confirmMove} {currentProject}. {dict.confirmMoveAfter}
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{dict.stayFrom}</span>
          <input
            type="date"
            name="stay_start"
            required
            value={periodStart}
            onChange={(event) => setPeriodStart(event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{dict.stayTo}</span>
          <input
            type="date"
            name="stay_end"
            required
            value={periodEnd}
            onChange={(event) => setPeriodEnd(event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
      </div>
      <p className="text-sm text-slate-600">{dict.stayIndependent}</p>
      <dl className="space-y-1 text-sm text-slate-700">
        <div>
          <dt className="inline font-medium">{dict.confirmProject}: </dt>
          <dd className="inline">{projectTitle}</dd>
        </div>
        {place ? (
          <div>
            <dt className="inline font-medium">{dict.confirmPlace}: </dt>
            <dd className="inline">{place}</dd>
          </div>
        ) : null}
        <div>
          <dt className="inline font-medium">{dict.confirmName}: </dt>
          <dd className="inline">{fullName}</dd>
        </div>
        <div>
          <dt className="inline font-medium">{dict.confirmStatus}: </dt>
          <dd className="inline">{statusLabel}</dd>
        </div>
        <div>
          <dt className="inline font-medium">{dict.confirmStay}: </dt>
          <dd className="inline">
            {periodStart && periodEnd ? `${periodStart} – ${periodEnd}` : dict.confirmStayMissing}
          </dd>
        </div>
        <div>
          <dt className="inline font-medium">{dict.confirmContact}: </dt>
          <dd className="inline">
            {contactPublic ? dict.confirmContactYes : dict.confirmContactNo}
          </dd>
        </div>
      </dl>
      <p className="text-sm text-slate-600">
        {dict.confirmProfile}{" "}
        <Link href={localePath(locale, "/profile")} className="text-emerald-700 hover:underline">
          {dict.confirmProfileLink}
        </Link>
      </p>
      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="confirmed" value="yes" required className="mt-1" />
        <span>{dict.confirmCheck}</span>
      </label>
      {state?.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      ) : null}
      {state?.message ? (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {state.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {pending ? dict.joining : dict.confirmJoin}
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

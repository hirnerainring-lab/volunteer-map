"use client";

import { useActionState, useState } from "react";
import { updateProfile, type ProfileState } from "@/lib/actions/profile";
import { statusFromStay } from "@/lib/dates";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Profile } from "@/lib/types";

export function ProfileForm({
  email,
  profile,
  locale,
  dict,
}: {
  email: string;
  profile: Profile | null;
  locale: Locale;
  dict: Dictionary["profile"];
}) {
  const [state, action, pending] = useActionState(updateProfile, null as ProfileState);
  const [stayStart, setStayStart] = useState(profile?.stay_start ?? "");
  const [stayEnd, setStayEnd] = useState(profile?.stay_end ?? "");
  const status = statusFromStay(stayStart, stayEnd);

  return (
    <form action={action} className="max-w-lg space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <input type="hidden" name="lang" value={locale} />
      <p className="text-sm text-slate-500">
        {dict.signedInAs} <span className="font-medium text-slate-800">{email}</span>
      </p>
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-slate-700">{dict.name}</span>
        <input
          name="full_name"
          defaultValue={profile?.full_name ?? ""}
          required
          className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />
      </label>
      <p className="text-sm">
        <span className="mb-1 block font-medium text-slate-700">{dict.status}</span>
        <span className="block rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800">
          {status === "alumni" ? dict.alumni : dict.active}
        </span>
        <span className="mt-1 block text-slate-600">{dict.statusHint}</span>
      </p>
      <p className="text-sm text-slate-600">{dict.stayHint}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{dict.stayFrom}</span>
          <input
            name="stay_start"
            type="date"
            value={stayStart}
            onChange={(event) => setStayStart(event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{dict.stayTo}</span>
          <input
            name="stay_end"
            type="date"
            value={stayEnd}
            onChange={(event) => setStayEnd(event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
      </div>
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-slate-700">{dict.phone}</span>
        <input
          name="phone"
          type="tel"
          autoComplete="tel"
          defaultValue={profile?.phone ?? ""}
          className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-slate-700">{dict.contactEmail}</span>
        <input
          name="contact_email"
          type="email"
          autoComplete="email"
          defaultValue={profile?.contact_email ?? ""}
          className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-slate-700">{dict.organization}</span>
        <input
          name="organization"
          defaultValue={profile?.organization ?? ""}
          className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />
      </label>
      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input
          name="publish_contact"
          type="checkbox"
          value="yes"
          defaultChecked={profile?.publish_contact === true}
          className="mt-1"
        />
        <span>{dict.publish}</span>
      </label>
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
        className="rounded-md bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? dict.saving : dict.save}
      </button>
    </form>
  );
}

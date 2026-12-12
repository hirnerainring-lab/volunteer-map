"use client";

import { useActionState } from "react";
import { createProject, type ProjectFormState } from "@/lib/actions/projects";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

function Field({
  label,
  name,
  type = "text",
  required,
  step,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  step?: string;
  placeholder?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        step={step}
        placeholder={placeholder}
        className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
      />
    </label>
  );
}

export function NewProjectForm({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary["newProject"];
}) {
  const [state, action, pending] = useActionState(
    createProject,
    null as ProjectFormState,
  );

  return (
    <form action={action} className="max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <input type="hidden" name="lang" value={locale} />
      <Field label={dict.titleLabel} name="title" required />
      <Field label={dict.category} name="category" placeholder={dict.categoryPlaceholder} />
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-slate-700">{dict.description}</span>
        <textarea
          name="description"
          rows={4}
          className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={dict.city} name="city_or_region" />
        <Field label={dict.country} name="country" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={dict.latitude} name="latitude" type="number" step="any" required placeholder="5.6037" />
        <Field label={dict.longitude} name="longitude" type="number" step="any" required placeholder="-0.1870" />
      </div>
      {state?.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? dict.saving : dict.submit}
      </button>
    </form>
  );
}

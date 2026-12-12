"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  signInWithMagicLink,
  signInWithPassword,
  signUpWithPassword,
  type AuthState,
} from "@/lib/actions/auth";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

const initial: AuthState = null;

function Field({
  label,
  name,
  type = "text",
  required,
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
      />
    </label>
  );
}

function Status({ state }: { state: AuthState }) {
  if (!state?.error && !state?.message) return null;
  return (
    <p
      className={`rounded-md px-3 py-2 text-sm ${
        state.error
          ? "bg-red-50 text-red-700"
          : "bg-emerald-50 text-emerald-800"
      }`}
    >
      {state.error ?? state.message}
    </p>
  );
}

export function LoginForm({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary["login"];
}) {
  const [signInState, signInAction, signInPending] = useActionState(
    signInWithPassword,
    initial,
  );
  const [signUpState, signUpAction, signUpPending] = useActionState(
    signUpWithPassword,
    initial,
  );
  const [magicState, magicAction, magicPending] = useActionState(
    signInWithMagicLink,
    initial,
  );

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <form action={signInAction} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <input type="hidden" name="lang" value={locale} />
        <h2 className="text-lg font-semibold text-slate-900">{dict.signIn}</h2>
        <Field label={dict.email} name="email" type="email" required autoComplete="email" />
        <Field
          label={dict.password}
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
        <Status state={signInState} />
        <button
          type="submit"
          disabled={signInPending}
          className="w-full rounded-md bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {signInPending ? dict.signingIn : dict.signIn}
        </button>
      </form>

      <div className="space-y-6">
        <form action={signUpAction} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <input type="hidden" name="lang" value={locale} />
          <h2 className="text-lg font-semibold text-slate-900">{dict.createAccount}</h2>
          <Field label={dict.name} name="full_name" autoComplete="name" />
          <Field label={dict.email} name="email" type="email" required autoComplete="email" />
          <Field
            label={dict.password}
            name="password"
            type="password"
            required
            autoComplete="new-password"
          />
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input name="accept_terms" type="checkbox" value="yes" required className="mt-1" />
            <span>
              {dict.acceptBefore}{" "}
              <Link href={localePath(locale, "/nutzungsbedingungen")} className="text-emerald-700 hover:underline">
                {dict.terms}
              </Link>{" "}
              {dict.acceptMiddle}{" "}
              <Link href={localePath(locale, "/datenschutz")} className="text-emerald-700 hover:underline">
                {dict.privacy}
              </Link>
              {dict.acceptAfter}
            </span>
          </label>
          <Status state={signUpState} />
          <button
            type="submit"
            disabled={signUpPending}
            className="w-full rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            {signUpPending ? dict.creating : dict.register}
          </button>
        </form>

        <form action={magicAction} className="space-y-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6">
          <input type="hidden" name="lang" value={locale} />
          <h2 className="text-lg font-semibold text-slate-900">{dict.magicTitle}</h2>
          <p className="text-sm text-slate-600">{dict.magicIntro}</p>
          <Field label={dict.email} name="email" type="email" required autoComplete="email" />
          <Status state={magicState} />
          <button
            type="submit"
            disabled={magicPending}
            className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {magicPending ? dict.sending : dict.sendLink}
          </button>
        </form>
      </div>
    </div>
  );
}

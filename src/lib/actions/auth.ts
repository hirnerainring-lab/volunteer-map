"use server";

import { redirect } from "next/navigation";
import { localePath } from "@/lib/i18n/config";
import { dictionaryFor, localeFromRequest } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string } | null;

export async function signInWithPassword(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);

  if (!email || !password) {
    return { error: dict.login.needCredentials };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: authErrorMessage(error.message, dict) };
  }

  redirect(localePath(locale, "/"));
}

function authErrorMessage(message: string, dict: ReturnType<typeof dictionaryFor>) {
  if (message === "Email not confirmed") {
    return dict.login.unconfirmed;
  }
  if (message.includes("Invalid login credentials")) {
    return dict.login.invalidLogin;
  }
  return message;
}

export async function signUpWithPassword(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const dict = dictionaryFor(await localeFromRequest(formData));

  if (!email || !password) {
    return { error: dict.login.needCredentials };
  }

  if (formData.get("accept_terms") !== "yes") {
    return { error: dict.login.needTerms };
  }

  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  return {
    message: dict.login.accountCreated,
  };
}

export async function signInWithMagicLink(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const dict = dictionaryFor(await localeFromRequest(formData));
  if (!email) {
    return { error: dict.login.needEmail };
  }

  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });

  if (error) {
    return { error: error.message };
  }

  return { message: dict.login.magicSent };
}

export async function signOut() {
  const locale = await localeFromRequest();
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(localePath(locale, "/"));
}

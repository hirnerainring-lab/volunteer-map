import { cookies, headers } from "next/headers";
import { io } from "next/cache";
import { dictionary as de } from "@/lib/i18n/messages/de";
import { dictionary as en } from "@/lib/i18n/messages/en";
import { dictionary as es } from "@/lib/i18n/messages/es";
import { dictionary as fr } from "@/lib/i18n/messages/fr";
import {
  defaultLocale,
  hasLocale,
  localeCookie,
  type Locale,
} from "@/lib/i18n/config";

const dictionaries = { de, en, es, fr };

export type Dictionary = typeof de;

export function dictionaryFor(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export async function localeFromRequest(formData?: FormData): Promise<Locale> {
  const fromForm = String(formData?.get("lang") ?? "");
  if (hasLocale(fromForm)) return fromForm;

  await io();
  const header = (await headers()).get("x-vm-lang");
  if (hasLocale(header)) return header;

  const cookie = (await cookies()).get(localeCookie)?.value;
  return hasLocale(cookie) ? cookie : defaultLocale;
}

export async function getDictionary(locale?: Locale) {
  return dictionaryFor(locale ?? (await localeFromRequest()));
}

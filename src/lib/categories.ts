import type { Locale } from "@/lib/i18n/config";

const categoryLabels: Record<string, Record<Locale, string>> = {
  education: {
    de: "Bildung",
    en: "Education",
    es: "Educación",
    fr: "Éducation",
  },
  health: {
    de: "Gesundheit",
    en: "Health",
    es: "Salud",
    fr: "Santé",
  },
  environment: {
    de: "Umwelt",
    en: "Environment",
    es: "Medio ambiente",
    fr: "Environnement",
  },
};

const categoryAliases: Record<string, string> = {
  bildung: "education",
  education: "education",
  educacion: "education",
  educación: "education",
  "éducation": "education",
  gesundheit: "health",
  health: "health",
  salud: "health",
  sante: "health",
  santé: "health",
  umwelt: "environment",
  environment: "environment",
  "medio ambiente": "environment",
  environnement: "environment",
};

function normalizeCategory(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function translateCategory(category: string, locale: Locale) {
  const key = categoryAliases[normalizeCategory(category)];
  if (!key) return category;
  return categoryLabels[key][locale];
}

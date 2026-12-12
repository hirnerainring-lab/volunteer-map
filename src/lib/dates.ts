import type { Locale } from "@/lib/i18n/config";
import type { Project } from "@/lib/types";

export function applyOwnStay(
  projects: Project[],
  userId: string,
  stayStart: string,
  stayEnd: string,
) {
  if (!stayStart && !stayEnd) return projects;
  return projects.map((project) => ({
    ...project,
    volunteers: (project.volunteers ?? []).map((volunteer) =>
      volunteer.id === userId
        ? {
            ...volunteer,
            start_date: stayStart || volunteer.start_date,
            end_date: stayEnd || volunteer.end_date,
          }
        : volunteer,
    ),
  }));
}

export function todayIso() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function statusFromStay(
  start: string | null | undefined,
  end: string | null | undefined,
  today = todayIso(),
): "active" | "alumni" {
  const endDate = end?.slice(0, 10) ?? "";
  if (endDate && endDate < today) return "alumni";
  return "active";
}

export function formatStay(
  start: string | null | undefined,
  end: string | null | undefined,
  locale: Locale = "de",
  labels: { stayFrom: string; stayTo: string } = { stayFrom: "ab", stayTo: "bis" },
) {
  const from = formatDate(start, locale);
  const to = formatDate(end, locale);
  if (from && to) return `${from} – ${to}`;
  if (from) return `${labels.stayFrom} ${from}`;
  if (to) return `${labels.stayTo} ${to}`;
  return "";
}

function formatDate(value: string | null | undefined, locale: Locale) {
  if (!value) return "";
  const [year, month, day] = value.slice(0, 10).split("-");
  if (!year || !month || !day) return value;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

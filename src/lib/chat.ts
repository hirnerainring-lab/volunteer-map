import type { SupabaseClient } from "@supabase/supabase-js";
import type { Locale } from "@/lib/i18n/config";

export type ChatThread = {
  id: string;
  user_a: string;
  user_b: string;
  created_at: string;
};

export type ChatMessage = {
  id: string;
  thread_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

export function volunteerAccountId(volunteer: { id: string; user_id?: string | null }) {
  return volunteer.user_id || volunteer.id;
}

export function otherParticipant(thread: ChatThread, userId: string) {
  return thread.user_a === userId ? thread.user_b : thread.user_a;
}

export function orderedPair(left: string, right: string) {
  return left < right ? { user_a: left, user_b: right } : { user_a: right, user_b: left };
}

export function chatInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  return letters || "?";
}

function berlinDay(value: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

function shiftDay(day: string, days: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function chatClock(iso: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function chatListTime(
  iso: string,
  locale: Locale,
  yesterday: string,
  now = new Date(),
) {
  const day = berlinDay(new Date(iso));
  const today = berlinDay(now);
  if (day === today) return chatClock(iso, locale);
  if (day === shiftDay(today, -1)) return yesterday;
  return new Intl.DateTimeFormat(locale, {
    timeZone: "Europe/Berlin",
    day: "2-digit",
    month: "2-digit",
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  }).format(new Date(iso));
}

export function chatDayLabel(
  iso: string,
  locale: Locale,
  labels: { today: string; yesterday: string },
  now = new Date(),
) {
  const day = berlinDay(new Date(iso));
  const today = berlinDay(now);
  if (day === today) return labels.today;
  if (day === shiftDay(today, -1)) return labels.yesterday;
  return new Intl.DateTimeFormat(locale, {
    timeZone: "Europe/Berlin",
    day: "numeric",
    month: "long",
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  }).format(new Date(iso));
}

export function chatDayKey(iso: string) {
  return berlinDay(new Date(iso));
}

export async function loadVolunteerNames(supabase: SupabaseClient, userIds: string[]) {
  const names = new Map<string, string>();
  if (userIds.length === 0) return names;

  const withUser = await supabase
    .from("volunteers")
    .select("id, user_id, full_name")
    .or(`user_id.in.(${userIds.join(",")}),id.in.(${userIds.join(",")})`);

  const rows = withUser.error
    ? (
        await supabase.from("volunteers").select("id, full_name").in("id", userIds)
      ).data
    : withUser.data;

  for (const row of rows ?? []) {
    const accountId =
      "user_id" in row && typeof row.user_id === "string" && row.user_id
        ? row.user_id
        : row.id;
    if (row.full_name && !names.has(accountId)) names.set(accountId, row.full_name);
  }

  return names;
}

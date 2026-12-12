"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { legal } from "@/lib/legal";
import { localePath } from "@/lib/i18n/config";
import { dictionaryFor, localeFromRequest } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export type SafetyState = { error?: string; message?: string } | null;

const reasons = new Set(["false", "abuse", "spam", "privacy", "other"]);
const targets = new Set(["project", "review", "message", "volunteer"]);

async function requireUser(formData: FormData) {
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(localePath(locale, "/login"));
  return { locale, dict, supabase, user };
}

function missingSafety(message: string) {
  return (
    message.includes("content_reports") ||
    message.includes("user_blocks") ||
    message.includes("confirm_volunteer_stay") ||
    message.includes("schema cache") ||
    message.includes("does not exist")
  );
}

export async function submitReport(
  _prev: SafetyState,
  formData: FormData,
): Promise<SafetyState> {
  const { dict, supabase, user } = await requireUser(formData);
  const targetType = String(formData.get("target_type") ?? "");
  const targetId = String(formData.get("target_id") ?? "");
  const reason = String(formData.get("reason") ?? "");
  const details = String(formData.get("details") ?? "").trim();

  if (!targets.has(targetType) || !targetId || !reasons.has(reason) || details.length > 500) {
    return { error: dict.safety.invalid };
  }

  const { error } = await supabase.from("content_reports").insert({
    reporter_id: user.id,
    target_type: targetType,
    target_id: targetId,
    reason,
    details,
  });

  if (error) {
    if (error.message.includes("duplicate") || error.message.includes("unique")) {
      return { message: dict.safety.alreadyReported };
    }
    return { error: missingSafety(error.message) ? dict.safety.sql : error.message };
  }

  return { message: dict.safety.reported };
}

export async function blockUser(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const blockedId = String(formData.get("blocked_id") ?? "");
  const { locale, dict, supabase, user } = await requireUser(formData);
  if (!blockedId || blockedId === user.id) return { error: dict.safety.invalid };

  const { error } = await supabase.from("user_blocks").insert({
    blocker_id: user.id,
    blocked_id: blockedId,
  });
  if (error && !error.message.includes("duplicate") && !error.message.includes("unique")) {
    return { error: missingSafety(error.message) ? dict.safety.sql : error.message };
  }

  redirect(localePath(locale, "/messages"));
}

export async function unblockUser(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const blockedId = String(formData.get("blocked_id") ?? "");
  const { dict, supabase, user } = await requireUser(formData);
  if (!blockedId) return { error: dict.safety.invalid };

  const { error } = await supabase
    .from("user_blocks")
    .delete()
    .eq("blocker_id", user.id)
    .eq("blocked_id", blockedId);

  if (error) return { error: missingSafety(error.message) ? dict.safety.sql : error.message };
  return { message: dict.safety.unblocked };
}

export async function confirmStay(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const volunteerId = String(formData.get("volunteer_id") ?? "");
  const projectId = String(formData.get("project_id") ?? "");
  const confirmed = String(formData.get("confirmed") ?? "") === "true";
  const { dict, supabase } = await requireUser(formData);
  if (!volunteerId || !projectId) return { error: dict.safety.invalid };

  const { error } = await supabase.rpc("confirm_volunteer_stay", {
    volunteer: volunteerId,
    confirmed,
  });
  if (error) {
    return { error: missingSafety(error.message) ? dict.safety.sql : dict.safety.confirmDenied };
  }

  updateTag("projects");
  updateTag(`project:${projectId}`);
  return { message: confirmed ? dict.safety.confirmed : dict.safety.unconfirmed };
}

async function requireOperator(formData: FormData) {
  const context = await requireUser(formData);
  if ((context.user.email ?? "").toLowerCase() !== legal.email) {
    return { ...context, allowed: false };
  }
  return { ...context, allowed: true };
}

export async function closeReport(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const reportId = String(formData.get("report_id") ?? "");
  const context = await requireOperator(formData);
  if (!context.allowed) return { error: context.dict.safety.confirmDenied };
  const { error } = await context.supabase.rpc("close_content_report", { report: reportId });
  if (error) return { error: missingSafety(error.message) ? context.dict.safety.sql : error.message };
  return { message: context.dict.safety.closed };
}

export async function hideReportedProject(
  _prev: SafetyState,
  formData: FormData,
): Promise<SafetyState> {
  const projectId = String(formData.get("project_id") ?? "");
  const context = await requireOperator(formData);
  if (!context.allowed) return { error: context.dict.safety.confirmDenied };
  const { error } = await context.supabase.rpc("set_project_hidden", {
    project: projectId,
    hidden: true,
  });
  if (error) return { error: missingSafety(error.message) ? context.dict.safety.sql : error.message };
  updateTag("projects");
  updateTag(`project:${projectId}`);
  return { message: context.dict.safety.hidden };
}

export async function hideReportedReview(
  _prev: SafetyState,
  formData: FormData,
): Promise<SafetyState> {
  const reviewId = String(formData.get("review_id") ?? "");
  const projectId = String(formData.get("project_id") ?? "");
  const context = await requireOperator(formData);
  if (!context.allowed) return { error: context.dict.safety.confirmDenied };
  const { error } = await context.supabase.rpc("set_review_hidden", {
    review: reviewId,
    hidden: true,
  });
  if (error) return { error: missingSafety(error.message) ? context.dict.safety.sql : error.message };
  updateTag("projects");
  if (projectId) updateTag(`project:${projectId}`);
  return { message: context.dict.safety.hidden };
}

"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isCountryName } from "@/lib/countries";
import { statusFromStay } from "@/lib/dates";
import { localePath } from "@/lib/i18n/config";
import { dictionaryFor, localeFromRequest } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export type ProjectFormState = { error?: string } | null;

export async function createProject(
  _prev: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const cityOrRegion = String(formData.get("city_or_region") ?? "").trim();
  const country = String(formData.get("country") ?? "").trim();
  const latitudeRaw = String(formData.get("latitude") ?? "").trim();
  const longitudeRaw = String(formData.get("longitude") ?? "").trim();
  const latitude = Number(latitudeRaw);
  const longitude = Number(longitudeRaw);
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);

  if (
    !title ||
    !country ||
    !isCountryName(locale, country) ||
    !latitudeRaw ||
    !longitudeRaw ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return { error: dict.newProject.invalid };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
  }

  const existing = await supabase.from("projects").select("id, title");
  if (existing.error) {
    return { error: dict.newProject.saveFailed };
  }
  const duplicate = (existing.data ?? []).some(
    (project) => project.title.trim().toLowerCase() === title.toLowerCase(),
  );
  if (duplicate) {
    return { error: dict.newProject.existingProject };
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({
      title,
      category,
      description,
      city_or_region: cityOrRegion,
      country,
      latitude,
      longitude,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    const message = error?.message ?? "";
    if (message.includes("created_by") || message.includes("schema cache")) {
      return { error: dict.myProjects.sql };
    }
    return { error: message || dict.newProject.saveFailed };
  }

  updateTag("projects");
  redirect(localePath(locale, "/projects"));
}

export type JoinState = { error?: string; message?: string } | null;

export async function joinProject(
  _prev: JoinState,
  formData: FormData,
): Promise<JoinState> {
  const projectId = String(formData.get("project_id") ?? "");
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);
  if (!projectId) {
    return { error: dict.project.missing };
  }

  if (formData.get("confirmed") !== "yes") {
    return { error: dict.project.needConfirm };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
  }

  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    dict.project.volunteerFallback;
  const email = user.email ?? "";
  const stayStart = String(formData.get("stay_start") ?? "").trim();
  const stayEnd = String(formData.get("stay_end") ?? "").trim();
  const status = statusFromStay(stayStart, stayEnd);
  if (!stayStart || !stayEnd) {
    return { error: dict.project.stayNeed };
  }
  if (stayEnd < stayStart) {
    return { error: dict.profile.stayOrder };
  }

  const memberships = await supabase
    .from("volunteers")
    .select("id, project_id, user_id")
    .or(`user_id.eq.${user.id},id.eq.${user.id}`);

  const ownMemberships = memberships.error
    ? (
        await supabase.from("volunteers").select("id, project_id").eq("id", user.id)
      ).data ?? []
    : memberships.data ?? [];

  if (ownMemberships.some((membership) => membership.project_id === projectId)) {
    return { message: dict.project.already };
  }

  const startDate = new Date();
  const row = {
    id: ownMemberships.length > 0 ? crypto.randomUUID() : user.id,
    user_id: user.id,
    project_id: projectId,
    full_name: fullName,
    status,
    start_date: stayStart,
    end_date: stayEnd,
    updated_at: startDate.toISOString(),
    contact_public: user.user_metadata?.publish_contact === true,
    phone:
      user.user_metadata?.publish_contact === true &&
      typeof user.user_metadata.phone === "string"
        ? user.user_metadata.phone
        : null,
    organization:
      user.user_metadata?.publish_contact === true &&
      typeof user.user_metadata.organization === "string"
        ? user.user_metadata.organization
        : null,
    email:
      user.user_metadata?.publish_contact === true &&
      typeof user.user_metadata.contact_email === "string" &&
      user.user_metadata.contact_email
        ? user.user_metadata.contact_email
        : email,
  };

  const { error } = await supabase.from("volunteers").insert(row);

  if (error && (error.message.includes("column") || error.message.includes("schema cache"))) {
    if (ownMemberships.length > 0 || error.message.includes("user_id")) {
      return { error: dict.project.projectStaySql };
    }
    const {
      contact_public: _contactPublic,
      phone: _phone,
      organization: _organization,
      user_id: _userId,
      ...basicRow
    } = row;
    const retry = await supabase.from("volunteers").insert(basicRow);
    if (retry.error) {
      return { error: retry.error.message };
    }
  } else if (error) {
    if (
      error.message.includes("foreign key") ||
      error.message.includes("policy") ||
      error.message.includes("duplicate") ||
      error.message.includes("user_id")
    ) {
      return { error: dict.project.projectStaySql };
    }
    return { error: error.message };
  }

  updateTag("projects");
  updateTag(`project:${projectId}`);
  redirect(localePath(locale, `/projects/${projectId}`));
}

export type LeaveState = { error?: string; message?: string } | null;

export async function leaveProject(
  _prev: LeaveState,
  formData: FormData,
): Promise<LeaveState> {
  const projectId = String(formData.get("project_id") ?? "");
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);

  if (!projectId) {
    return { error: dict.project.missing };
  }

  if (formData.get("confirmed") !== "yes") {
    return { error: dict.project.leaveNeedConfirm };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
  }

  const deleted = await supabase
    .from("volunteers")
    .delete()
    .eq("project_id", projectId)
    .or(`user_id.eq.${user.id},id.eq.${user.id}`);

  const error = deleted.error
    ? (
        await supabase
          .from("volunteers")
          .delete()
          .eq("project_id", projectId)
          .eq("id", user.id)
      ).error
    : null;

  if (error) {
    if (error.message.includes("policy") || error.message.includes("permission")) {
      return { error: dict.project.leaveSql };
    }
    return { error: error.message };
  }

  await supabase
    .from("project_reviews")
    .delete()
    .eq("project_id", projectId)
    .eq("user_id", user.id);

  updateTag("projects");
  updateTag(`project:${projectId}`);
  redirect(localePath(locale, `/projects/${projectId}`));
}

export type ReviewState = { error?: string; message?: string } | null;

function reviewsMissing(message: string) {
  return (
    message.includes("project_reviews") ||
    message.includes("schema cache") ||
    message.includes("does not exist")
  );
}

export async function saveReview(
  _prev: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const projectId = String(formData.get("project_id") ?? "");
  const rating = Number(formData.get("rating"));
  const comment = String(formData.get("comment") ?? "").trim();
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);

  if (!projectId) {
    return { error: dict.project.missing };
  }

  if (!Number.isInteger(rating) || rating < 0 || rating > 5 || comment.length > 800) {
    return { error: dict.project.reviewInvalid };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
  }

  const membershipResult = await supabase
    .from("volunteers")
    .select("id")
    .eq("project_id", projectId)
    .or(`user_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle();

  const membership = membershipResult.error
    ? (
        await supabase
          .from("volunteers")
          .select("id")
          .eq("project_id", projectId)
          .eq("id", user.id)
          .maybeSingle()
      ).data
    : membershipResult.data;

  if (!membership) {
    return { error: dict.project.reviewNeedJoin };
  }

  const { error } = await supabase.from("project_reviews").upsert(
    {
      project_id: projectId,
      user_id: user.id,
      rating,
      comment,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "project_id,user_id" },
  );

  if (error) {
    return { error: reviewsMissing(error.message) ? dict.project.reviewSql : error.message };
  }

  updateTag("projects");
  updateTag(`project:${projectId}`);
  return { message: dict.project.reviewSaved };
}

export async function deleteReview(
  _prev: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const projectId = String(formData.get("project_id") ?? "");
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);

  if (!projectId) {
    return { error: dict.project.missing };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
  }

  const { error } = await supabase
    .from("project_reviews")
    .delete()
    .eq("project_id", projectId)
    .eq("user_id", user.id);

  if (error) {
    return { error: reviewsMissing(error.message) ? dict.project.reviewSql : error.message };
  }

  updateTag("projects");
  updateTag(`project:${projectId}`);
  return { message: dict.project.reviewDeleted };
}

export type StayState = { error?: string; message?: string } | null;

export async function updateProjectStay(
  _prev: StayState,
  formData: FormData,
): Promise<StayState> {
  const projectId = String(formData.get("project_id") ?? "");
  const stayStart = String(formData.get("stay_start") ?? "").trim();
  const stayEnd = String(formData.get("stay_end") ?? "").trim();
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);

  if (!projectId) {
    return { error: dict.project.missing };
  }
  if (!stayStart || !stayEnd) {
    return { error: dict.project.stayNeed };
  }
  if (stayEnd < stayStart) {
    return { error: dict.profile.stayOrder };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
  }

  const updated = await supabase
    .from("volunteers")
    .update({
      start_date: stayStart,
      end_date: stayEnd,
      status: statusFromStay(stayStart, stayEnd),
      updated_at: new Date().toISOString(),
    })
    .eq("project_id", projectId)
    .or(`user_id.eq.${user.id},id.eq.${user.id}`);

  const error = updated.error
    ? (
        await supabase
          .from("volunteers")
          .update({
            start_date: stayStart,
            end_date: stayEnd,
            status: statusFromStay(stayStart, stayEnd),
            updated_at: new Date().toISOString(),
          })
          .eq("project_id", projectId)
          .eq("id", user.id)
      ).error
    : null;

  if (error) {
    return { error: error.message };
  }

  updateTag("projects");
  updateTag(`project:${projectId}`);
  return { message: dict.project.staySaved };
}

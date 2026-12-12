"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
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
  const latitude = Number(formData.get("latitude"));
  const longitude = Number(formData.get("longitude"));
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);

  if (!title || !country || Number.isNaN(latitude) || Number.isNaN(longitude)) {
    return { error: dict.newProject.invalid };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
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
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message ?? dict.newProject.saveFailed };
  }

  updateTag("projects");
  redirect(localePath(locale, `/projects/${data.id}`));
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
  const status = user.user_metadata?.status === "alumni" ? "alumni" : "active";

  const { data: existing } = await supabase
    .from("volunteers")
    .select("id, project_id")
    .eq("id", user.id)
    .maybeSingle();

  if (existing?.project_id === projectId) {
    return { message: dict.project.already };
  }

  const startDate = new Date();
  const endDate = new Date(startDate);
  endDate.setFullYear(endDate.getFullYear() + 1);
  const stayStart =
    typeof user.user_metadata?.stay_start === "string" && user.user_metadata.stay_start
      ? user.user_metadata.stay_start
      : startDate.toISOString().slice(0, 10);
  const stayEnd =
    typeof user.user_metadata?.stay_end === "string" && user.user_metadata.stay_end
      ? user.user_metadata.stay_end
      : endDate.toISOString().slice(0, 10);

  const row = {
    id: user.id,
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

  const { error } = existing
    ? await supabase.from("volunteers").update(row).eq("id", user.id)
    : await supabase.from("volunteers").insert(row);

  if (error && (error.message.includes("column") || error.message.includes("schema cache"))) {
    const { contact_public: _contactPublic, phone: _phone, organization: _organization, ...basicRow } = row;
    const retry = existing
      ? await supabase.from("volunteers").update(basicRow).eq("id", user.id)
      : await supabase.from("volunteers").insert(basicRow);
    if (retry.error) {
      return { error: retry.error.message };
    }
  } else if (error) {
    return { error: error.message };
  }

  updateTag("projects");
  updateTag(`project:${projectId}`);
  redirect(localePath(locale, `/projects/${projectId}`));
}

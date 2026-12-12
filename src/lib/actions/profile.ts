"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { statusFromStay } from "@/lib/dates";
import { localePath } from "@/lib/i18n/config";
import { dictionaryFor, localeFromRequest } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export type ProfileState = { error?: string; message?: string } | null;

export async function updateProfile(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const stayStart = String(formData.get("stay_start") ?? "").trim();
  const stayEnd = String(formData.get("stay_end") ?? "").trim();
  const status = statusFromStay(stayStart, stayEnd);
  const phone = String(formData.get("phone") ?? "").trim();
  const contactEmail = String(formData.get("contact_email") ?? "").trim();
  const organization = String(formData.get("organization") ?? "").trim();
  const publishContact = formData.get("publish_contact") === "yes";
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);

  if (publishContact && !contactEmail && !phone && !organization) {
    return { error: dict.profile.needPublicField };
  }

  if (!fullName) {
    return { error: dict.profile.needName };
  }

  if (stayStart && stayEnd && stayEnd < stayStart) {
    return { error: dict.profile.stayOrder };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(localePath(locale, "/login"));
  }

  const { error } = await supabase.auth.updateUser({
    data: {
      full_name: fullName,
      status,
      stay_start: stayStart,
      stay_end: stayEnd,
      phone,
      contact_email: contactEmail,
      organization,
      publish_contact: publishContact,
    },
  });

  if (error) {
    return { error: error.message };
  }

  const volunteerUpdate = {
    full_name: fullName,
    email: publishContact ? contactEmail : "",
    phone: publishContact ? phone : null,
    organization: publishContact ? organization : null,
    contact_public: publishContact,
  };

  const volunteerResult = await supabase
    .from("volunteers")
    .update(volunteerUpdate)
    .or(`user_id.eq.${user.id},id.eq.${user.id}`);

  const volunteerError = volunteerResult.error
    ? (
        await supabase.from("volunteers").update(volunteerUpdate).eq("id", user.id)
      ).error
    : null;

  if (!volunteerError) {
    const memberships = await supabase
      .from("volunteers")
      .select("id, start_date, end_date")
      .or(`user_id.eq.${user.id},id.eq.${user.id}`);
    const rows = memberships.error
      ? (
          await supabase
            .from("volunteers")
            .select("id, start_date, end_date")
            .eq("id", user.id)
        ).data
      : memberships.data;

    for (const row of rows ?? []) {
      await supabase
        .from("volunteers")
        .update({ status: statusFromStay(row.start_date, row.end_date) })
        .eq("id", row.id);
    }
  }

  if (volunteerError) {
    if (volunteerError.message.includes("column") || volunteerError.message.includes("schema cache")) {
      return { error: dict.profile.missingColumns };
    }
    return { error: volunteerError.message };
  }

  updateTag("projects");
  return { message: dict.profile.saved };
}

"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { localePath } from "@/lib/i18n/config";
import { dictionaryFor, localeFromRequest } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export type ProfileState = { error?: string; message?: string } | null;

export async function updateProfile(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const status = String(formData.get("status") ?? "active");
  const stayStart = String(formData.get("stay_start") ?? "").trim();
  const stayEnd = String(formData.get("stay_end") ?? "").trim();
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
      status: status === "alumni" ? "alumni" : "active",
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

  const volunteerUpdate: {
    start_date?: string;
    end_date?: string;
    full_name: string;
    status: string;
    email?: string;
    phone?: string | null;
    organization?: string | null;
    contact_public?: boolean;
  } = {
    full_name: fullName,
    status: status === "alumni" ? "alumni" : "active",
    email: publishContact ? contactEmail : "",
    phone: publishContact ? phone : null,
    organization: publishContact ? organization : null,
    contact_public: publishContact,
  };
  if (stayStart) volunteerUpdate.start_date = stayStart;
  if (stayEnd) volunteerUpdate.end_date = stayEnd;

  const { error: volunteerError } = await supabase
    .from("volunteers")
    .update(volunteerUpdate)
    .eq("id", user.id);

  if (volunteerError) {
    if (volunteerError.message.includes("column") || volunteerError.message.includes("schema cache")) {
      return { error: dict.profile.missingColumns };
    }
    return { error: volunteerError.message };
  }

  updateTag("projects");
  return { message: dict.profile.saved };
}

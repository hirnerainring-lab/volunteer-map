import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { defaultLocale, hasLocale, localeCookie, localePath } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";

const otpTypes = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function safeNext(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  return next;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = safeNext(searchParams.get("next"));
  const cookie = (await cookies()).get(localeCookie)?.value;
  const locale = hasLocale(cookie) ? cookie : defaultLocale;
  const target = next.startsWith(`/${locale}`)
    ? next
    : localePath(locale, next.startsWith("/") ? next : `/${next}`);

  const supabase = await createClient();
  let signedIn = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    signedIn = !error;
  } else if (tokenHash && type && otpTypes.has(type as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      type: type as EmailOtpType,
      token_hash: tokenHash,
    });
    signedIn = !error;
  }

  if (signedIn) {
    return NextResponse.redirect(`${origin}${target}`);
  }

  const reason = searchParams.get("error_code") === "otp_expired" ? "expired" : "auth";
  return NextResponse.redirect(
    `${origin}${localePath(locale, "/login")}?error=${reason}`,
  );
}

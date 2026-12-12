import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { defaultLocale, hasLocale, localeCookie, localePath } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  const cookie = (await cookies()).get(localeCookie)?.value;
  const locale = hasLocale(cookie) ? cookie : defaultLocale;
  const target = next.startsWith(`/${locale}`) ? next : localePath(locale, next.startsWith("/") ? next : `/${next}`);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${target}`);
    }
  }

  return NextResponse.redirect(`${origin}${localePath(locale, "/login")}?error=auth`);
}

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  hasLocale,
  localeCookie,
  preferredLocale,
} from "@/lib/i18n/config";

function isStaticPath(pathname: string) {
  return (
    pathname.startsWith("/auth/") ||
    pathname === "/manifest.webmanifest" ||
    /\.[a-z0-9]+$/i.test(pathname)
  );
}

async function withSession(request: NextRequest, lang?: string) {
  const requestHeaders = new Headers(request.headers);
  if (lang) requestHeaders.set("x-vm-lang", lang);
  let supabaseResponse = NextResponse.next({
    request: { headers: requestHeaders },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request: { headers: requestHeaders },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  await supabase.auth.getUser();
  return supabaseResponse;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasAuthReturn =
    request.nextUrl.searchParams.has("code") ||
    request.nextUrl.searchParams.has("token_hash");

  if (hasAuthReturn && !pathname.startsWith("/auth/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  if (isStaticPath(pathname) || pathname.startsWith("/api/")) {
    return withSession(request);
  }

  const first = pathname.split("/")[1];
  if (!hasLocale(first)) {
    const locale = preferredLocale(
      request.headers.get("accept-language"),
      request.cookies.get(localeCookie)?.value,
    );
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    const redirectResponse = NextResponse.redirect(url);
    redirectResponse.cookies.set(localeCookie, locale, {
      path: "/",
      sameSite: "lax",
    });
    return redirectResponse;
  }

  const response = await withSession(request, first);
  response.cookies.set(localeCookie, first, { path: "/", sameSite: "lax" });
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|offline.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

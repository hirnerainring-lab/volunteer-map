import Link from "next/link";
import { signOut } from "@/lib/actions/auth";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export async function AuthNav({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <Link
        href={localePath(locale, "/login")}
        className="rounded-md bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-700"
      >
        {dict.nav.signIn}
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href={localePath(locale, "/profile")}
        className="hidden rounded-md px-2 py-1 text-slate-600 hover:text-slate-900 md:inline"
      >
        {dict.nav.profile}
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          className="rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          {dict.nav.signOut}
        </button>
      </form>
    </div>
  );
}

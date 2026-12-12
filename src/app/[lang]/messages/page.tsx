import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ChatInbox } from "@/components/ChatInbox";
import { ChatRefresh } from "@/components/ChatRefresh";
import { loadChatInbox } from "@/lib/chat-inbox";
import { hasLocale, localePath } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.chat.title };
}

export default function MessagesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-6 text-slate-500">…</p>}>
      <MessagesContent params={params} />
    </Suspense>
  );
}

async function MessagesContent({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = dictionaryFor(lang);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(localePath(lang, "/login"));

  const inbox = await loadChatInbox(lang, dict);
  if (inbox.error) {
    return (
      <p className="m-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">{inbox.error}</p>
    );
  }

  return (
    <div className="flex min-h-0 flex-1">
      <ChatRefresh />
      <aside className="flex min-h-0 w-full flex-col border-r border-slate-200 md:w-[380px]">
        <ChatInbox
          conversations={inbox.conversations}
          locale={lang}
          publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""}
          labels={{
            title: dict.chat.title,
            search: dict.chat.search,
            searchEmpty: dict.chat.searchEmpty,
            empty: dict.chat.empty,
            you: dict.chat.you,
            enable: dict.chat.enablePush,
            disable: dict.chat.disablePush,
            enabled: dict.chat.pushEnabled,
            unsupported: dict.chat.pushUnsupported,
            denied: dict.chat.pushDenied,
            failed: dict.chat.pushFailed,
          }}
        />
      </aside>
      <section className="hidden min-h-0 flex-1 items-center justify-center bg-[#f0f2f5] px-8 text-center md:flex">
        <div className="max-w-sm">
          <p className="text-2xl font-semibold text-slate-800">{dict.chat.title}</p>
          <p className="mt-3 text-sm leading-6 text-slate-600">{dict.chat.selectChat}</p>
        </div>
      </section>
    </div>
  );
}

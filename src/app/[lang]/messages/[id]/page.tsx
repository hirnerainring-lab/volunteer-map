import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BlockUserForm } from "@/components/BlockUserForm";
import { ChatAvatar } from "@/components/ChatAvatar";
import { ChatComposer } from "@/components/ChatComposer";
import { ReportForm } from "@/components/ReportForm";
import { ChatInbox } from "@/components/ChatInbox";
import { ChatRefresh } from "@/components/ChatRefresh";
import { ChatScroll } from "@/components/ChatScroll";
import {
  chatClock,
  chatDayKey,
  chatDayLabel,
  loadVolunteerNames,
  otherParticipant,
  type ChatMessage,
  type ChatThread,
} from "@/lib/chat";
import { loadChatInbox } from "@/lib/chat-inbox";
import { hasLocale, localePath, type Locale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang } = await params;
  const dict = dictionaryFor(hasLocale(lang) ? lang : "de");
  return { title: dict.chat.title };
}

export default function MessageThreadPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-6 text-slate-500">…</p>}>
      <ThreadContent params={params} />
    </Suspense>
  );
}

function TickIcon({ read }: { read: boolean }) {
  return (
    <svg viewBox="0 0 16 12" className="h-3 w-4" aria-hidden="true">
      <path
        d="M1.2 6.2 3.6 8.6 8.4 2.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {read ? (
        <path
          d="M5.4 6.2 7.8 8.6 12.6 2.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  );
}

async function ThreadContent({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { id, lang } = await params;
  if (!hasLocale(lang)) notFound();
  const locale: Locale = lang;
  const dict = dictionaryFor(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(localePath(locale, "/login"));

  const threadResult = await supabase
    .from("chat_threads")
    .select("id, user_a, user_b, created_at")
    .eq("id", id)
    .maybeSingle();

  if (threadResult.error) {
    return (
      <p className="m-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">{dict.chat.sql}</p>
    );
  }

  const thread = threadResult.data as ChatThread | null;
  if (!thread || (thread.user_a !== user.id && thread.user_b !== user.id)) notFound();

  await supabase
    .from("chat_messages")
    .update({ read_at: new Date().toISOString() })
    .eq("thread_id", thread.id)
    .neq("sender_id", user.id)
    .is("read_at", null);

  const messagesResult = await supabase
    .from("chat_messages")
    .select("id, thread_id, sender_id, body, created_at, read_at")
    .eq("thread_id", thread.id)
    .order("created_at", { ascending: true });

  const otherId = otherParticipant(thread, user.id);
  const names = await loadVolunteerNames(supabase, [otherId]);
  const name = names.get(otherId) || dict.project.volunteerFallback;
  const messages = (messagesResult.data ?? []) as ChatMessage[];
  const blockedResult = await supabase.rpc("chat_is_blocked", { other: otherId });
  const blocked = blockedResult.data === true;
  const lastOther = [...messages].reverse().find((message) => message.sender_id !== user.id);
  const inbox = await loadChatInbox(locale, dict);

  return (
    <div className="flex min-h-0 flex-1">
      <ChatRefresh />
      <aside className="hidden min-h-0 w-[380px] shrink-0 flex-col border-r border-slate-200 md:flex">
        <ChatInbox
          conversations={inbox.conversations}
          activeId={thread.id}
          locale={locale}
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
      <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#efeae2]">
        <header className="border-b border-slate-200 bg-[#f0f2f5] px-3 py-2.5">
          <div className="flex items-center gap-3">
            <Link
              href={localePath(locale, "/messages")}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:bg-white md:hidden"
              aria-label={dict.chat.back}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path
                  d="M15 5 8 12l7 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
            <ChatAvatar name={name} size="sm" />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-semibold text-slate-900">{name}</h1>
              <p className="text-xs leading-4 text-slate-500">{dict.chat.privateNote}</p>
            </div>
            <BlockUserForm blockedId={otherId} locale={locale} label={dict.safety.block} />
          </div>
          <div className="mt-1">
            <ReportForm
              targetType={lastOther ? "message" : "volunteer"}
              targetId={lastOther?.id ?? otherId}
              locale={locale}
              dict={dict.safety}
            />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-8">
          {messages.length === 0 ? (
            <p className="mx-auto mt-8 w-fit rounded-lg bg-[#fff5c4] px-3 py-2 text-center text-sm text-slate-700 shadow-sm">
              {dict.chat.noMessages}
            </p>
          ) : (
            <ol className="space-y-1.5">
              {messages.map((message, index) => {
                const mine = message.sender_id === user.id;
                const day = chatDayKey(message.created_at);
                const previousDay = index > 0 ? chatDayKey(messages[index - 1].created_at) : "";
                return (
                  <li key={message.id}>
                    {day !== previousDay ? (
                      <p className="my-3 text-center">
                        <span className="rounded-lg bg-white/90 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
                          {chatDayLabel(message.created_at, locale, dict.chat)}
                        </span>
                      </p>
                    ) : null}
                    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[80%] rounded-lg px-2.5 py-1.5 text-sm shadow-sm ${
                          mine
                            ? "rounded-tr-sm bg-[#d9fdd3] text-slate-900"
                            : "rounded-tl-sm bg-white text-slate-900"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{message.body}</p>
                        <p className="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-slate-500">
                          <span>{chatClock(message.created_at, locale)}</span>
                          {mine ? (
                            <span
                              className={message.read_at ? "text-sky-600" : "text-slate-500"}
                              aria-label={message.read_at ? dict.chat.readStatus : dict.chat.sentStatus}
                            >
                              <TickIcon read={Boolean(message.read_at)} />
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <ChatScroll count={messages.length} />
        </div>
        {blocked ? (
          <p className="border-t border-slate-200 bg-[#f0f2f5] px-4 py-3 text-sm text-slate-700">
            {dict.chat.blocked}
          </p>
        ) : (
          <ChatComposer threadId={thread.id} locale={locale} dict={dict.chat} />
        )}
      </section>
    </div>
  );
}

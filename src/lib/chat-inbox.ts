import { createClient } from "@/lib/supabase/server";
import {
  chatListTime,
  loadVolunteerNames,
  otherParticipant,
  type ChatMessage,
  type ChatThread,
} from "@/lib/chat";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type ChatPreview = {
  id: string;
  name: string;
  preview: string;
  timeLabel: string;
  unread: number;
  mine: boolean;
};

export async function loadChatInbox(
  locale: Locale,
  dict: Dictionary,
): Promise<{ error?: string; userId: string; conversations: ChatPreview[] }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { userId: "", conversations: [] };

  const threadsResult = await supabase
    .from("chat_threads")
    .select("id, user_a, user_b, created_at")
    .or(`user_a.eq.${user.id},user_b.eq.${user.id}`);

  if (threadsResult.error) {
    return { error: dict.chat.sql, userId: user.id, conversations: [] };
  }

  const threads = (threadsResult.data ?? []) as ChatThread[];
  const messagesResult =
    threads.length === 0
      ? { data: [] as ChatMessage[], error: null }
      : await supabase
          .from("chat_messages")
          .select("id, thread_id, sender_id, body, created_at, read_at")
          .in(
            "thread_id",
            threads.map((thread) => thread.id),
          )
          .order("created_at", { ascending: false });

  const messages = (messagesResult.data ?? []) as ChatMessage[];
  const names = await loadVolunteerNames(
    supabase,
    threads.map((thread) => otherParticipant(thread, user.id)),
  );

  const conversations = threads
    .filter((thread) => messages.some((message) => message.thread_id === thread.id))
    .map((thread) => {
      const otherId = otherParticipant(thread, user.id);
      const threadMessages = messages.filter((message) => message.thread_id === thread.id);
      const last = threadMessages[0];
      const stamp = last?.created_at ?? thread.created_at;
      return {
        id: thread.id,
        name: names.get(otherId) || dict.project.volunteerFallback,
        preview: last?.body || dict.chat.noMessages,
        timeLabel: chatListTime(stamp, locale, dict.chat.yesterday),
        unread: threadMessages.filter(
          (message) => message.sender_id !== user.id && !message.read_at,
        ).length,
        mine: Boolean(last && last.sender_id === user.id),
        stamp,
      };
    })
    .sort((left, right) => right.stamp.localeCompare(left.stamp))
    .map(({ stamp: _stamp, ...conversation }) => conversation);

  return { userId: user.id, conversations };
}

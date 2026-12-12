"use server";

import { sendNotification, setVapidDetails } from "web-push";
import { redirect } from "next/navigation";
import { orderedPair, otherParticipant, type ChatThread } from "@/lib/chat";
import { localePath } from "@/lib/i18n/config";
import { dictionaryFor, localeFromRequest } from "@/lib/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";

export type ChatState = { error?: string; message?: string } | null;

function missingChat(message: string) {
  return (
    message.includes("chat_threads") ||
    message.includes("chat_messages") ||
    message.includes("push_subscriptions") ||
    message.includes("schema cache") ||
    message.includes("does not exist")
  );
}

async function isBlocked(
  supabase: Awaited<ReturnType<typeof createClient>>,
  otherId: string,
) {
  const result = await supabase.rpc("chat_is_blocked", { other: otherId });
  if (result.error) return false;
  return result.data === true;
}

async function requireUser(formData: FormData) {
  const locale = await localeFromRequest(formData);
  const dict = dictionaryFor(locale);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(localePath(locale, "/login"));
  return { locale, dict, supabase, user };
}

export async function startChat(
  _prev: ChatState,
  formData: FormData,
): Promise<ChatState> {
  const recipientId = String(formData.get("recipient_id") ?? "");
  const { locale, dict, supabase, user } = await requireUser(formData);

  if (!recipientId || recipientId === user.id) {
    return { error: dict.chat.cannotMessage };
  }

  if (await isBlocked(supabase, recipientId)) {
    return { error: dict.chat.blocked };
  }

  const pair = orderedPair(user.id, recipientId);
  const existing = await supabase
    .from("chat_threads")
    .select("id")
    .eq("user_a", pair.user_a)
    .eq("user_b", pair.user_b)
    .maybeSingle();

  if (existing.error) {
    return { error: missingChat(existing.error.message) ? dict.chat.sql : existing.error.message };
  }

  if (existing.data?.id) {
    redirect(localePath(locale, `/messages/${existing.data.id}`));
  }

  const created = await supabase.from("chat_threads").insert(pair).select("id").single();
  if (created.error || !created.data) {
    const message = created.error?.message ?? "";
    if (message.includes("duplicate") || message.includes("unique")) {
      const again = await supabase
        .from("chat_threads")
        .select("id")
        .eq("user_a", pair.user_a)
        .eq("user_b", pair.user_b)
        .maybeSingle();
      if (again.data?.id) redirect(localePath(locale, `/messages/${again.data.id}`));
    }
    if (message.includes("foreign key")) {
      return { error: dict.chat.noAccount };
    }
    return { error: missingChat(message) ? dict.chat.sql : message || dict.chat.cannotMessage };
  }

  redirect(localePath(locale, `/messages/${created.data.id}`));
}

async function notifyRecipient(
  supabase: Awaited<ReturnType<typeof createClient>>,
  recipientId: string,
  threadId: string,
) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:hirnerainring@gmail.com";
  if (!publicKey || !privateKey) return;

  const { data } = await supabase.rpc("chat_recipient_subscriptions", {
    recipient: recipientId,
  });

  setVapidDetails(subject, publicKey, privateKey);
  const payload = JSON.stringify({
    title: "Volunteer Map",
    body: "Neue Nachricht",
    url: `/messages/${threadId}`,
  });

  await Promise.all(
    ((data ?? []) as Array<{ endpoint: string; p256dh: string; auth: string }>).map((subscription) =>
      sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        payload,
      ).catch(() => undefined),
    ),
  );
}

export async function sendChatMessage(
  _prev: ChatState,
  formData: FormData,
): Promise<ChatState> {
  const threadId = String(formData.get("thread_id") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  const { dict, supabase, user } = await requireUser(formData);

  if (!threadId) return { error: dict.chat.missing };
  if (!body || body.length > 2000) return { error: dict.chat.invalid };

  const threadResult = await supabase
    .from("chat_threads")
    .select("id, user_a, user_b, created_at")
    .eq("id", threadId)
    .maybeSingle();

  if (threadResult.error) {
    return { error: missingChat(threadResult.error.message) ? dict.chat.sql : threadResult.error.message };
  }

  const thread = threadResult.data as ChatThread | null;
  if (!thread || (thread.user_a !== user.id && thread.user_b !== user.id)) {
    return { error: dict.chat.missing };
  }

  if (await isBlocked(supabase, otherParticipant(thread, user.id))) {
    return { error: dict.chat.blocked };
  }

  const since = new Date(Date.now() - 60_000).toISOString();
  const recent = await supabase
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("sender_id", user.id)
    .gte("created_at", since);
  if ((recent.count ?? 0) >= 8) {
    return { error: dict.chat.rateLimited };
  }

  const { error } = await supabase.from("chat_messages").insert({
    thread_id: threadId,
    sender_id: user.id,
    body,
  });

  if (error) {
    if (error.message.includes("chat rate limited")) return { error: dict.chat.rateLimited };
    return { error: missingChat(error.message) ? dict.chat.sql : error.message };
  }

  await notifyRecipient(supabase, otherParticipant(thread, user.id), threadId);
  return { message: dict.chat.sent };
}

export async function savePushSubscription(subscription: {
  endpoint: string;
  p256dh: string;
  auth: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signed-out" };

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.p256dh,
      auth: subscription.auth,
    },
    { onConflict: "endpoint" },
  );

  if (error) return { error: error.message };
  return { ok: true };
}

export async function deletePushSubscription(endpoint: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "signed-out" };

  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", user.id)
    .eq("endpoint", endpoint);

  if (error) return { error: error.message };
  return { ok: true };
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChatAvatar } from "@/components/ChatAvatar";
import { PushToggle } from "@/components/PushToggle";
import type { ChatPreview } from "@/lib/chat-inbox";
import { localePath, type Locale } from "@/lib/i18n/config";

export function ChatInbox({
  conversations,
  activeId,
  locale,
  publicKey,
  labels,
}: {
  conversations: ChatPreview[];
  activeId?: string;
  locale: Locale;
  publicKey: string;
  labels: {
    title: string;
    search: string;
    searchEmpty: string;
    empty: string;
    you: string;
    enable: string;
    disable: string;
    enabled: string;
    unsupported: string;
    denied: string;
    failed: string;
  };
}) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return conversations;
    return conversations.filter(
      (conversation) =>
        conversation.name.toLowerCase().includes(needle) ||
        conversation.preview.toLowerCase().includes(needle),
    );
  }, [conversations, query]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="border-b border-slate-200 px-4 pb-3 pt-4">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{labels.title}</h1>
        <label className="mt-3 block">
          <span className="sr-only">{labels.search}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.search}
            className="w-full rounded-lg bg-slate-100 px-3 py-2 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <p className="px-4 py-6 text-sm leading-6 text-slate-600">{labels.empty}</p>
        ) : visible.length === 0 ? (
          <p className="px-4 py-6 text-sm text-slate-600">{labels.searchEmpty}</p>
        ) : (
          <ul>
            {visible.map((conversation) => {
              const active = conversation.id === activeId;
              return (
                <li key={conversation.id}>
                  <Link
                    href={localePath(locale, `/messages/${conversation.id}`)}
                    className={`flex items-center gap-3 px-4 py-3 ${
                      active ? "bg-slate-100" : "hover:bg-slate-50"
                    }`}
                  >
                    <ChatAvatar name={conversation.name} />
                    <span className="min-w-0 flex-1 border-b border-slate-100 pb-3">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="truncate font-medium text-slate-900">{conversation.name}</span>
                        <span
                          className={`shrink-0 text-xs ${
                            conversation.unread > 0 ? "font-semibold text-emerald-700" : "text-slate-500"
                          }`}
                        >
                          {conversation.timeLabel}
                        </span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-3">
                        <span className="truncate text-sm text-slate-500">
                          {conversation.mine ? `${labels.you}: ${conversation.preview}` : conversation.preview}
                        </span>
                        {conversation.unread > 0 ? (
                          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-xs font-semibold text-white">
                            {conversation.unread}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="border-t border-slate-100 px-3 py-2">
        <PushToggle
          compact
          publicKey={publicKey}
          labels={{
            enable: labels.enable,
            disable: labels.disable,
            enabled: labels.enabled,
            unsupported: labels.unsupported,
            denied: labels.denied,
            failed: labels.failed,
          }}
        />
      </div>
    </div>
  );
}

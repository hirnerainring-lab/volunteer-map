"use client";

import { useEffect, useState } from "react";
import { deletePushSubscription, savePushSubscription } from "@/lib/actions/chat";

function urlBase64ToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

export function PushToggle({
  publicKey,
  labels,
  compact = false,
}: {
  publicKey: string;
  compact?: boolean;
  labels: {
    enable: string;
    disable: string;
    enabled: string;
    unsupported: string;
    denied: string;
    failed: string;
  };
}) {
  const [status, setStatus] = useState("");
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    navigator.serviceWorker.ready
      .then((registration) => registration.pushManager.getSubscription())
      .then((subscription) => setEnabled(Boolean(subscription)))
      .catch(() => undefined);
  }, []);

  async function enable() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !publicKey) {
      setStatus(labels.unsupported);
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setStatus(labels.denied);
      return;
    }

    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
      setStatus(labels.failed);
      return;
    }

    const result = await savePushSubscription({
      endpoint: json.endpoint,
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
    });
    if (result.error) {
      setStatus(labels.failed);
      return;
    }

    setEnabled(true);
    setStatus(labels.enabled);
  }

  async function disable() {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      await deletePushSubscription(subscription.endpoint);
      await subscription.unsubscribe();
    }
    setEnabled(false);
    setStatus("");
  }

  return (
    <div className={compact ? "" : "rounded-xl border border-slate-200 bg-white p-4"}>
      <button
        type="button"
        onClick={enabled ? disable : enable}
        className={
          compact
            ? "text-sm font-medium text-emerald-700 hover:underline"
            : "rounded-md border border-emerald-600 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
        }
      >
        {enabled ? labels.disable : labels.enable}
      </button>
      {status ? <p className="mt-1 text-xs text-slate-600">{status}</p> : null}
    </div>
  );
}

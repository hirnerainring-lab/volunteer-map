"use client";

import { useActionState } from "react";
import {
  closeReport,
  hideReportedProject,
  hideReportedReview,
  type SafetyState,
} from "@/lib/actions/safety";
import type { Locale } from "@/lib/i18n/config";

export function ModerationActions({
  reportId,
  targetType,
  targetId,
  locale,
  labels,
}: {
  reportId: string;
  targetType: string;
  targetId: string;
  locale: Locale;
  labels: { close: string; hideProject: string; hideReview: string };
}) {
  const [closeState, closeAction, closePending] = useActionState(closeReport, null as SafetyState);
  const [projectState, projectAction, projectPending] = useActionState(
    hideReportedProject,
    null as SafetyState,
  );
  const [reviewState, reviewAction, reviewPending] = useActionState(
    hideReportedReview,
    null as SafetyState,
  );
  const message = closeState?.message || projectState?.message || reviewState?.message;
  const error = closeState?.error || projectState?.error || reviewState?.error;

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <form action={closeAction}>
        <input type="hidden" name="report_id" value={reportId} />
        <input type="hidden" name="lang" value={locale} />
        <button
          type="submit"
          disabled={closePending}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        >
          {labels.close}
        </button>
      </form>
      {targetType === "project" ? (
        <form action={projectAction}>
          <input type="hidden" name="project_id" value={targetId} />
          <input type="hidden" name="lang" value={locale} />
          <button
            type="submit"
            disabled={projectPending}
            className="rounded-md bg-slate-800 px-3 py-1.5 text-sm text-white"
          >
            {labels.hideProject}
          </button>
        </form>
      ) : null}
      {targetType === "review" ? (
        <form action={reviewAction}>
          <input type="hidden" name="review_id" value={targetId} />
          <input type="hidden" name="lang" value={locale} />
          <button
            type="submit"
            disabled={reviewPending}
            className="rounded-md bg-slate-800 px-3 py-1.5 text-sm text-white"
          >
            {labels.hideReview}
          </button>
        </form>
      ) : null}
      {error ? <p className="w-full text-sm text-red-700">{error}</p> : null}
      {message ? <p className="w-full text-sm text-emerald-700">{message}</p> : null}
    </div>
  );
}

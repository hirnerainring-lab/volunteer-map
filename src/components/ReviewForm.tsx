"use client";

import { useActionState } from "react";
import { deleteReview, saveReview, type ReviewState } from "@/lib/actions/projects";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { ProjectReview } from "@/lib/types";

export function ReviewForm({
  projectId,
  locale,
  dict,
  existing,
}: {
  projectId: string;
  locale: Locale;
  dict: Dictionary["project"];
  existing: ProjectReview | null;
}) {
  const [state, action, pending] = useActionState(saveReview, null as ReviewState);
  const [deleteState, deleteAction, deleting] = useActionState(
    deleteReview,
    null as ReviewState,
  );

  return (
    <div className="space-y-3">
      <form action={action} className="space-y-3">
        <input type="hidden" name="project_id" value={projectId} />
        <input type="hidden" name="lang" value={locale} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">{dict.reviewStars}</legend>
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-sm text-slate-700 has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50"
              >
                <input
                  type="radio"
                  name="rating"
                  value={value}
                  required
                  defaultChecked={existing?.rating === value}
                />
                <span aria-hidden="true">
                  <span className="text-amber-600">{"★".repeat(value)}</span>
                  <span className="text-slate-300">{"★".repeat(5 - value)}</span>
                </span>
                <span className="sr-only">
                  {value}{" "}
                  {locale === "fr" ? (value <= 1 ? dict.starOne : dict.starsLabel) : value === 1 ? dict.starOne : dict.starsLabel}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{dict.reviewComment}</span>
          <textarea
            name="comment"
            rows={3}
            maxLength={800}
            defaultValue={existing?.comment ?? ""}
            placeholder={dict.reviewCommentPlaceholder}
            className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
        {state?.error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
        ) : null}
        {state?.message ? (
          <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {state.message}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {pending ? dict.reviewSaving : existing ? dict.reviewUpdate : dict.reviewSave}
        </button>
      </form>
      {existing ? (
        <form action={deleteAction}>
          <input type="hidden" name="project_id" value={projectId} />
          <input type="hidden" name="lang" value={locale} />
          {deleteState?.error ? (
            <p className="mb-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {deleteState.error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={deleting}
            className="text-sm font-medium text-slate-600 hover:underline disabled:opacity-60"
          >
            {dict.reviewDelete}
          </button>
        </form>
      ) : null}
    </div>
  );
}

import { ReportForm } from "@/components/ReportForm";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { ProjectReview } from "@/lib/types";

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <span className="text-amber-600" aria-label={`${rating} ${label}`}>
      {"★".repeat(rating)}
      <span className="text-slate-300">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

function starWord(
  rating: number,
  locale: Locale,
  dict: Dictionary["project"],
) {
  const singular = locale === "fr" ? rating <= 1 : rating === 1;
  return singular ? dict.starOne : dict.starsLabel;
}

export function ReviewList({
  reviews,
  locale,
  dict,
  safety,
  viewerId,
}: {
  reviews: ProjectReview[];
  locale: Locale;
  dict: Dictionary["project"];
  safety?: Dictionary["safety"];
  viewerId?: string;
}) {
  if (reviews.length === 0) {
    return <p className="text-sm text-slate-500">{dict.reviewsEmpty}</p>;
  }

  return (
    <ul className="divide-y divide-slate-100">
      {reviews.map((review) => (
        <li key={review.id} className="py-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-slate-800">
              {review.reviewer_name || dict.volunteerFallback}
            </span>
            <Stars rating={review.rating} label={starWord(review.rating, locale, dict)} />
          </div>
          {review.comment ? (
            <p className="mt-1 whitespace-pre-wrap text-slate-600">{review.comment}</p>
          ) : null}
          <p className="mt-1 text-xs text-slate-500">
            {new Intl.DateTimeFormat(locale, {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            }).format(new Date(review.created_at))}
          </p>
          {safety && viewerId && review.user_id !== viewerId ? (
            <div className="mt-2">
              <ReportForm
                targetType="review"
                targetId={review.id}
                locale={locale}
                dict={safety}
              />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

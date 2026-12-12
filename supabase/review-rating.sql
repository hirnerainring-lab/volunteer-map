-- Sternbewertung von 0 bis 5 erlauben.
-- Im Supabase SQL Editor einmal ausführen.

alter table public.project_reviews
  drop constraint if exists project_reviews_rating_check;

alter table public.project_reviews
  add constraint project_reviews_rating_check
  check (rating between 0 and 5);

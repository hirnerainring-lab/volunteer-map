import { cacheLife, cacheTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicClient } from "@/lib/supabase/public";
import { statusFromStay } from "@/lib/dates";
import type { Project, ProjectReview, Volunteer } from "@/lib/types";

const PROJECT_COLUMNS =
  "id, title, category, description, city_or_region, country, latitude, longitude, created_at";

const PROJECT_OWNER_COLUMNS = `${PROJECT_COLUMNS}, created_by, hidden`;

const VOLUNTEER_COLUMNS =
  "id, project_id, user_id, full_name, status, start_date, end_date";

const VOLUNTEER_PUBLIC_COLUMNS =
  `${VOLUNTEER_COLUMNS}, email, phone, organization, contact_public, confirmed_at`;

const VOLUNTEER_LEGACY_COLUMNS =
  "id, project_id, full_name, status, start_date, end_date";

async function loadVolunteers(
  supabase: SupabaseClient,
  projectIds: string[],
) {
  if (projectIds.length === 0) return { volunteers: [] as Volunteer[], error: null };

  const publicResult = await supabase
    .from("volunteers")
    .select(VOLUNTEER_PUBLIC_COLUMNS)
    .in("project_id", projectIds);

  if (!publicResult.error) {
    return { volunteers: (publicResult.data ?? []) as Volunteer[], error: null };
  }

  const publicWithoutConfirm = await supabase
    .from("volunteers")
    .select(`${VOLUNTEER_COLUMNS}, email, phone, organization, contact_public`)
    .in("project_id", projectIds);

  if (!publicWithoutConfirm.error) {
    return { volunteers: (publicWithoutConfirm.data ?? []) as Volunteer[], error: null };
  }

  const { data, error } = await supabase
    .from("volunteers")
    .select(VOLUNTEER_COLUMNS)
    .in("project_id", projectIds);

  if (!error) {
    return { volunteers: (data ?? []) as Volunteer[], error: null };
  }

  const legacy = await supabase
    .from("volunteers")
    .select(VOLUNTEER_LEGACY_COLUMNS)
    .in("project_id", projectIds);

  if (legacy.error) return { volunteers: [] as Volunteer[], error: legacy.error.message };
  return { volunteers: (legacy.data ?? []) as Volunteer[], error: null };
}

async function loadReviews(supabase: SupabaseClient, projectIds: string[]) {
  if (projectIds.length === 0) {
    return { reviews: [] as ProjectReview[], error: null as string | null };
  }

  const withHidden = await supabase
    .from("project_reviews")
    .select("id, project_id, user_id, rating, comment, created_at, hidden")
    .in("project_id", projectIds)
    .order("created_at", { ascending: false });

  if (!withHidden.error) {
    const reviews = ((withHidden.data ?? []) as Array<ProjectReview & { hidden?: boolean | null }>).filter(
      (review) => review.hidden !== true,
    );
    return { reviews, error: null };
  }

  const { data, error } = await supabase
    .from("project_reviews")
    .select("id, project_id, user_id, rating, comment, created_at")
    .in("project_id", projectIds)
    .order("created_at", { ascending: false });

  if (error) {
    return { reviews: [] as ProjectReview[], error: error.message };
  }

  return { reviews: (data ?? []) as ProjectReview[], error: null };
}

function attachReviews(projects: Project[], reviews: ProjectReview[]) {
  const byProject = new Map<string, ProjectReview[]>();
  for (const review of reviews) {
    const list = byProject.get(review.project_id) ?? [];
    list.push(review);
    byProject.set(review.project_id, list);
  }

  return projects.map((project) => {
    const projectReviews = (byProject.get(project.id) ?? []).map((review) => ({
      ...review,
      reviewer_name:
        project.volunteers?.find(
          (volunteer) => volunteer.user_id === review.user_id || volunteer.id === review.user_id,
        )?.full_name,
    }));
    const ratingCount = projectReviews.length;
    const ratingAverage =
      ratingCount === 0
        ? null
        : projectReviews.reduce((sum, review) => sum + review.rating, 0) / ratingCount;

    return {
      ...project,
      reviews: projectReviews,
      ratingAverage,
      ratingCount,
    };
  });
}

function attachVolunteers(projects: Project[], volunteers: Volunteer[]) {
  const byProject = new Map<string, Volunteer[]>();
  for (const volunteer of volunteers) {
    const list = byProject.get(volunteer.project_id) ?? [];
    list.push({
      ...volunteer,
      status: statusFromStay(volunteer.start_date, volunteer.end_date),
    });
    byProject.set(volunteer.project_id, list);
  }
  return projects.map((project) => ({
    ...project,
    volunteers: byProject.get(project.id) ?? [],
  }));
}

export async function queryProjects(supabase: SupabaseClient): Promise<{
  projects: Project[];
  error: string | null;
}> {
  const owned = await supabase
    .from("projects")
    .select(PROJECT_OWNER_COLUMNS)
    .order("created_at", { ascending: false });

  const loaded = owned.error
    ? await supabase.from("projects").select(PROJECT_COLUMNS).order("created_at", { ascending: false })
    : owned;

  if (loaded.error) {
    return { projects: [], error: loaded.error.message };
  }

  const projects = ((loaded.data ?? []) as Project[]).filter((project) => project.hidden !== true);
  const volunteers = await loadVolunteers(
    supabase,
    projects.map((project) => project.id),
  );

  const withVolunteers = attachVolunteers(projects, volunteers.volunteers);
  const reviews = await loadReviews(
    supabase,
    projects.map((project) => project.id),
  );

  return {
    projects: attachReviews(withVolunteers, reviews.reviews),
    error: volunteers.error,
  };
}

const POINT_COLUMNS = "id, latitude, longitude";

export async function getProjectPoints(): Promise<{
  projects: Project[];
  error: string | null;
}> {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");

  const { data, error } = await createPublicClient()
    .from("projects")
    .select(POINT_COLUMNS);

  if (error) {
    return { projects: [], error: error.message };
  }

  const projects = ((data ?? []) as Pick<Project, "id" | "latitude" | "longitude">[]).map(
    (point) => ({
      id: point.id,
      title: "",
      category: "",
      description: "",
      city_or_region: "",
      country: "",
      latitude: point.latitude,
      longitude: point.longitude,
      volunteers: [],
      reviews: [],
      ratingAverage: null,
      ratingCount: 0,
    }),
  );

  return { projects, error: null };
}

export async function getProjects(): Promise<{
  projects: Project[];
  error: string | null;
}> {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");

  return queryProjects(createPublicClient());
}

export async function queryProjectById(
  supabase: SupabaseClient,
  id: string,
): Promise<{
  project: Project | null;
  error: string | null;
  reviewsError: string | null;
}> {
  const owned = await supabase
    .from("projects")
    .select(PROJECT_OWNER_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  const loaded = owned.error
    ? await supabase.from("projects").select(PROJECT_COLUMNS).eq("id", id).maybeSingle()
    : owned;

  if (loaded.error) {
    return { project: null, error: loaded.error.message, reviewsError: null };
  }

  const data = loaded.data as Project | null;
  if (!data || data.hidden === true) {
    return { project: null, error: null, reviewsError: null };
  }

  const volunteers = await loadVolunteers(supabase, [id]);
  const [withVolunteers] = attachVolunteers([data as Project], volunteers.volunteers);
  const reviews = await loadReviews(supabase, [id]);
  const [project] = attachReviews([withVolunteers], reviews.reviews);
  return {
    project,
    error: volunteers.error,
    reviewsError: reviews.error,
  };
}

export async function getProjectById(id: string): Promise<{
  project: Project | null;
  error: string | null;
}> {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects", `project:${id}`);

  return queryProjectById(createPublicClient(), id);
}

import { cacheLife, cacheTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicClient } from "@/lib/supabase/public";
import type { Project, Volunteer } from "@/lib/types";

const PROJECT_COLUMNS =
  "id, title, category, description, city_or_region, country, latitude, longitude, created_at";

const VOLUNTEER_COLUMNS =
  "id, project_id, full_name, status, start_date, end_date";

const VOLUNTEER_PUBLIC_COLUMNS =
  `${VOLUNTEER_COLUMNS}, email, phone, organization, contact_public`;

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

  const { data, error } = await supabase
    .from("volunteers")
    .select(VOLUNTEER_COLUMNS)
    .in("project_id", projectIds);

  if (error) return { volunteers: [] as Volunteer[], error: error.message };
  return { volunteers: (data ?? []) as Volunteer[], error: null };
}

function attachVolunteers(projects: Project[], volunteers: Volunteer[]) {
  const byProject = new Map<string, Volunteer[]>();
  for (const volunteer of volunteers) {
    const list = byProject.get(volunteer.project_id) ?? [];
    list.push(volunteer);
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
  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) {
    return { projects: [], error: error.message };
  }

  const projects = (data ?? []) as Project[];
  const volunteers = await loadVolunteers(
    supabase,
    projects.map((project) => project.id),
  );

  return {
    projects: attachVolunteers(projects, volunteers.volunteers),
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
}> {
  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return { project: null, error: error.message };
  }

  if (!data) {
    return { project: null, error: null };
  }

  const volunteers = await loadVolunteers(supabase, [id]);
  const [project] = attachVolunteers([data as Project], volunteers.volunteers);
  return { project, error: volunteers.error };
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

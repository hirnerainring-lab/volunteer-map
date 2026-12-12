export type VolunteerStatus = "active" | "alumni";

export type Volunteer = {
  id: string;
  project_id: string;
  user_id?: string | null;
  full_name: string;
  status: VolunteerStatus | string;
  start_date: string | null;
  end_date: string | null;
  email?: string | null;
  phone?: string | null;
  organization?: string | null;
  contact_public?: boolean | null;
  confirmed_at?: string | null;
};

export type ProjectReview = {
  id: string;
  project_id: string;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer_name?: string;
};

export type Project = {
  id: string;
  title: string;
  category: string;
  description: string;
  city_or_region: string;
  country: string;
  latitude: number;
  longitude: number;
  created_at?: string;
  created_by?: string | null;
  hidden?: boolean | null;
  volunteers?: Volunteer[];
  reviews?: ProjectReview[];
  ratingAverage?: number | null;
  ratingCount?: number;
};

export type Profile = {
  id: string;
  full_name: string;
  status: VolunteerStatus | string;
  stay_start: string;
  stay_end: string;
  phone: string;
  contact_email: string;
  organization: string;
  publish_contact: boolean;
};

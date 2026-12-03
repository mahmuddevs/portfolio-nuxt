export interface Project {
  id?: string;
  _id?: string;
  slug: string;
  title: string;
  description: string;
  image?: string;
  images: string[];
  tags: string[];
  githubFrontendUrl?: string;
  githubBackendUrl?: string;
  liveUrl: string;
  featured: boolean;
  client?: string;
  role?: string;
  timeline?: string;
  overview?: string;
  challenges?: string;
  solution?: string;
  features?: string[];
}

export interface ProjectsMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages: number;
}

export interface ProjectsResponse {
  projects: Project[];
  meta?: ProjectsMeta;
}

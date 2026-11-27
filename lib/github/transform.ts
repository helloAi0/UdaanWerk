import "server-only";
import type { GithubRepo, GithubUserProfile } from "./fetch";

export interface ProjectDraft {
  source_repo_id: number;
  name: string;
  description: string | null;
  url: string;
  homepage: string | null;
  primary_language: string | null;
  languages: Record<string, number>;
  stars: number;
  forks: number;
  topics: string[];
  last_pushed: string | null;
  readme_excerpt: string | null;
  is_fork: boolean;
  confirmed: boolean;
}

export interface GithubSourcePayload {
  github_login: string;
  github_node_id: string;
  fetched_at: string;
  user: GithubUserProfile;
  project_drafts: ProjectDraft[];
}

export function reposToSourcePayload(
  user: GithubUserProfile,
  repos: GithubRepo[]
): GithubSourcePayload {
  const project_drafts: ProjectDraft[] = repos
    .filter((r) => !r.is_private)
    .map((r) => ({
      source_repo_id: r.id,
      name: r.name,
      description: r.description,
      url: r.html_url,
      homepage: r.homepage,
      primary_language: r.language,
      languages: r.languages,
      stars: r.stargazers_count,
      forks: r.forks_count,
      topics: r.topics,
      last_pushed: r.pushed_at,
      readme_excerpt: r.readme_excerpt,
      is_fork: r.is_fork,
      confirmed: false,
    }));

  return {
    github_login: user.login,
    github_node_id: user.node_id,
    fetched_at: new Date().toISOString(),
    user,
    project_drafts,
  };
}

import "server-only";
import type { Octokit } from "@octokit/rest";

export interface GithubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  topics: string[];
  pushed_at: string | null;
  created_at: string | null;
  languages: Record<string, number>;
  readme_excerpt: string | null;
  is_fork: boolean;
  is_private: boolean;
}

export interface GithubUserProfile {
  login: string;
  node_id: string;
  name: string | null;
  email: string | null;
  bio: string | null;
  location: string | null;
  blog: string | null;
  public_repos: number;
  avatar_url: string;
  html_url: string;
}

export async function fetchGithubUser(octokit: Octokit): Promise<GithubUserProfile> {
  const { data } = await octokit.rest.users.getAuthenticated();
  return {
    login: data.login,
    node_id: data.node_id,
    name: data.name ?? null,
    email: data.email ?? null,
    bio: data.bio ?? null,
    location: data.location ?? null,
    blog: data.blog ?? null,
    public_repos: data.public_repos,
    avatar_url: data.avatar_url,
    html_url: data.html_url,
  };
}

export async function fetchRepos(octokit: Octokit): Promise<GithubRepo[]> {
  const repos: GithubRepo[] = [];
  const iterator = octokit.paginate.iterator(
    octokit.rest.repos.listForAuthenticatedUser,
    {
      sort: "pushed",
      direction: "desc",
      per_page: 100,
      type: "owner",
    }
  );

  for await (const { data: page } of iterator) {
    for (const repo of page) {
      if (repo.archived) continue;
      repos.push({
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        description: repo.description ?? null,
        html_url: repo.html_url,
        homepage: repo.homepage ?? null,
        stargazers_count: repo.stargazers_count ?? 0,
        forks_count: repo.forks_count ?? 0,
        language: repo.language ?? null,
        topics: repo.topics ?? [],
        pushed_at: repo.pushed_at ?? null,
        created_at: repo.created_at ?? null,
        languages: {},
        readme_excerpt: null,
        is_fork: repo.fork,
        is_private: repo.private,
      });
    }
    // Stay within primary rate limit: 5000 req/hr
    if (repos.length >= 50) break;
  }

  // Enrich top 20 non-fork repos with languages + README excerpt
  const top = repos.filter((r) => !r.is_fork).slice(0, 20);
  await Promise.allSettled(
    top.map(async (repo) => {
      const [langsResult, readmeResult] = await Promise.allSettled([
        octokit.rest.repos.listLanguages({
          owner: repo.full_name.split("/")[0]!,
          repo: repo.name,
        }),
        octokit.rest.repos.getReadme({
          owner: repo.full_name.split("/")[0]!,
          repo: repo.name,
          mediaType: { format: "raw" },
        }),
      ]);

      if (langsResult.status === "fulfilled") {
        repo.languages = langsResult.value.data as Record<string, number>;
      }
      if (readmeResult.status === "fulfilled") {
        const raw =
          typeof readmeResult.value.data === "string"
            ? readmeResult.value.data
            : "";
        repo.readme_excerpt = raw.slice(0, 400) || null;
      }
    })
  );

  return repos;
}

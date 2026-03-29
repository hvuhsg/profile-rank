const GITHUB_API = 'https://api.github.com';

interface GitHubUser {
	login: string;
	name: string | null;
	avatar_url: string;
	bio: string | null;
	public_repos: number;
	followers: number;
	following: number;
	type: string; // "User" or "Organization"
}

interface GitHubRepo {
	name: string;
	full_name: string;
	fork: boolean;
	stargazers_count: number;
	forks_count: number;
	watchers_count: number;
	language: string | null;
	description: string | null;
	created_at: string;
	updated_at: string;
	pushed_at: string;
	size: number;
	open_issues_count: number;
	has_wiki: boolean;
	has_pages: boolean;
	license: { spdx_id: string } | null;
	topics: string[];
	default_branch: string;
}

interface GitHubCommit {
	sha: string;
	commit: {
		message: string;
		author: { date: string };
	};
}

interface GitHubPullRequest {
	number: number;
	state: string;
	merged_at: string | null;
	created_at: string;
}

export interface RepoQualityInfo {
	name: string;
	sizeKB: number;
	hasReadme: boolean;
}

export interface GitHubProfile {
	user: GitHubUser;
	repos: GitHubRepo[];
	recentCommits: number;
	pullRequests: { total: number; merged: number };
	repoQualityInfo: RepoQualityInfo[];
	isOrg: boolean;
}

async function githubFetch<T>(path: string, token?: string): Promise<T> {
	const headers: Record<string, string> = {
		Accept: 'application/vnd.github.v3+json',
		'User-Agent': 'github-ranker'
	};
	if (token) headers.Authorization = `Bearer ${token}`;

	const res = await fetch(`${GITHUB_API}${path}`, { headers });
	if (res.status === 404) throw new Error('User not found');
	if (res.status === 403) throw new Error('GitHub API rate limit exceeded. Try again later or add a GITHUB_TOKEN.');
	if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
	return res.json() as Promise<T>;
}

export async function fetchGitHubProfile(username: string, token?: string): Promise<GitHubProfile> {
	const user = await githubFetch<GitHubUser>(`/users/${username}`, token);

	// Fetch up to 100 repos (sorted by recently pushed)
	const repos = await githubFetch<GitHubRepo[]>(
		`/users/${username}/repos?per_page=100&sort=pushed&type=owner`,
		token
	);

	const isOrg = user.type === 'Organization';

	// Count recent commits across top 5 most recently pushed repos (skip for orgs)
	let recentCommits = 0;
	if (!isOrg) {
		const topRepos = repos.filter((r) => !r.fork).slice(0, 5);
		const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString();

		const commitPromises = topRepos.map(async (repo) => {
			try {
				const commits = await githubFetch<GitHubCommit[]>(
					`/repos/${repo.full_name}/commits?author=${username}&since=${sixMonthsAgo}&per_page=100`,
					token
				);
				return commits.length;
			} catch {
				return 0;
			}
		});
		const commitCounts = await Promise.all(commitPromises);
		recentCommits = commitCounts.reduce((sum, c) => sum + c, 0);
	}

	// Check README existence for top 30 non-fork repos
	const reposToCheck = repos.filter((r) => !r.fork).slice(0, 30);
	const qualityPromises = reposToCheck.map(async (repo): Promise<RepoQualityInfo> => {
		let hasReadme = false;
		try {
			const res = await fetch(`${GITHUB_API}/repos/${repo.full_name}/readme`, {
				method: 'HEAD',
				headers: {
					Accept: 'application/vnd.github.v3+json',
					'User-Agent': 'github-ranker',
					...(token ? { Authorization: `Bearer ${token}` } : {})
				}
			});
			hasReadme = res.ok;
		} catch {
			// ignore
		}
		return { name: repo.name, sizeKB: repo.size, hasReadme };
	});
	const repoQualityInfo = await Promise.all(qualityPromises);

	// Fetch pull requests (skip for orgs)
	let prTotal = 0;
	let prMerged = 0;
	if (!isOrg) {
		try {
			const prSearch = await githubFetch<{ total_count: number }>(
				`/search/issues?q=author:${username}+type:pr&per_page=1`,
				token
			);
			prTotal = prSearch.total_count;

			const mergedSearch = await githubFetch<{ total_count: number }>(
				`/search/issues?q=author:${username}+type:pr+is:merged&per_page=1`,
				token
			);
			prMerged = mergedSearch.total_count;
		} catch {
			// Search API may fail for unauthenticated requests
		}
	}

	return {
		user,
		repos: repos.filter((r) => !r.fork),
		recentCommits,
		pullRequests: { total: prTotal, merged: prMerged },
		repoQualityInfo,
		isOrg
	};
}

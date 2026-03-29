import type { GitHubProfile } from './github';

export interface ScoreBreakdown {
	stars: number;
	forks: number;
	repoQuality: number;
	commitActivity: number;
	pullRequests: number;
	communityImpact: number;
	codediversity: number;
	total: number;
	rank: string;
}

/**
 * Scores a GitHub profile on a 0-100 scale across multiple dimensions.
 *
 * Categories (max points):
 * - Stars (20): Popularity of repos
 * - Forks (10): How much others build on your work
 * - Repo Quality (20): Repos with >2000 lines of code and a README
 * - Commit Activity (20): Recent commit frequency
 * - Pull Requests (15): PR count and merge rate
 * - Community Impact (5): Followers
 * - Code Diversity (10): Language variety
 */
export function calculateScore(profile: GitHubProfile): ScoreBreakdown {
	const { repos, recentCommits, pullRequests, user } = profile;

	// Stars (0-20)
	const totalStars = repos.reduce((sum, r) => sum + r.stargazers_count, 0);
	const stars = Math.min(20, Math.round((Math.log2(totalStars + 1) / Math.log2(1001)) * 20));

	// Forks (0-10)
	const totalForks = repos.reduce((sum, r) => sum + r.forks_count, 0);
	const forks = Math.min(10, Math.round((Math.log2(totalForks + 1) / Math.log2(501)) * 10));

	// Repo Quality (0-20) — repos with >2000 lines of code + a README
	// GitHub repo size is in KB. ~50 bytes/line → 2000 lines ≈ 100KB
	const MIN_SIZE_KB = 100;
	const qualityRepos = profile.repoQualityInfo.filter(
		(r) => r.sizeKB >= MIN_SIZE_KB && r.hasReadme
	).length;
	const repoQuality = Math.min(20, Math.round((Math.log2(qualityRepos + 1) / Math.log2(21)) * 20));

	// Commit Activity (0-20) — recent commits in last 6 months
	const commitActivity = Math.min(20, Math.round((Math.log2(recentCommits + 1) / Math.log2(301)) * 20));

	// Pull Requests (0-15)
	let prScore = 0;
	if (pullRequests.total > 0) {
		const prCountScore = Math.min(8, Math.round((Math.log2(pullRequests.total + 1) / Math.log2(201)) * 8));
		const mergeRate = pullRequests.merged / pullRequests.total;
		const mergeScore = Math.round(mergeRate * 7);
		prScore = prCountScore + mergeScore;
	}
	const pullRequestsScore = Math.min(15, prScore);

	// Community Impact (0-5)
	const communityImpact = Math.min(5, Math.round((Math.log2(user.followers + 1) / Math.log2(1001)) * 5));

	// Code Diversity (0-10) — unique languages
	const languages = new Set(repos.map((r) => r.language).filter(Boolean));
	const codeDiv = Math.min(10, Math.round((languages.size / 8) * 10));
	const codeDiversity = Math.min(10, codeDiv);

	const total = stars + forks + repoQuality + commitActivity + pullRequestsScore + communityImpact + codeDiversity;

	return {
		stars,
		forks,
		repoQuality,
		commitActivity,
		pullRequests: pullRequestsScore,
		communityImpact,
		codeDiversity,
		total,
		rank: getRank(total)
	};
}

function getRank(score: number): string {
	if (score >= 90) return 'S';
	if (score >= 75) return 'A';
	if (score >= 60) return 'B';
	if (score >= 45) return 'C';
	if (score >= 30) return 'D';
	return 'E';
}

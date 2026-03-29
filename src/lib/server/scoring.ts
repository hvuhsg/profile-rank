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
 * User categories (max points):
 * - Stars (20), Forks (10), Repo Quality (20), Commit Activity (20),
 *   Pull Requests (15), Community Impact (5), Code Diversity (10)
 *
 * Org categories (commits & PRs not applicable — points redistributed):
 * - Stars (30), Forks (20), Repo Quality (30), Community Impact (10),
 *   Code Diversity (10)
 */
export function calculateScore(profile: GitHubProfile): ScoreBreakdown {
	const { repos, recentCommits, pullRequests, user, isOrg } = profile;

	const MIN_SIZE_KB = 100;
	const qualityRepos = profile.repoQualityInfo.filter(
		(r) => r.sizeKB >= MIN_SIZE_KB && r.hasReadme
	).length;
	const languages = new Set(repos.map((r) => r.language).filter(Boolean));
	const totalStars = repos.reduce((sum, r) => sum + r.stargazers_count, 0);
	const totalForks = repos.reduce((sum, r) => sum + r.forks_count, 0);

	if (isOrg) {
		// Org scoring: no commits or PRs, redistribute to other categories
		const stars = Math.min(30, Math.round((Math.log2(totalStars + 1) / Math.log2(1001)) * 30));
		const forks = Math.min(20, Math.round((Math.log2(totalForks + 1) / Math.log2(501)) * 20));
		const repoQuality = Math.min(30, Math.round((Math.log2(qualityRepos + 1) / Math.log2(21)) * 30));
		const communityImpact = Math.min(10, Math.round((Math.log2(user.followers + 1) / Math.log2(1001)) * 10));
		const codeDiversity = Math.min(10, Math.round((languages.size / 8) * 10));

		const total = stars + forks + repoQuality + communityImpact + codeDiversity;

		return {
			stars,
			forks,
			repoQuality,
			commitActivity: 0,
			pullRequests: 0,
			communityImpact,
			codeDiversity,
			total,
			rank: getRank(total)
		};
	}

	// User scoring
	const stars = Math.min(20, Math.round((Math.log2(totalStars + 1) / Math.log2(1001)) * 20));
	const forks = Math.min(10, Math.round((Math.log2(totalForks + 1) / Math.log2(501)) * 10));
	const repoQuality = Math.min(20, Math.round((Math.log2(qualityRepos + 1) / Math.log2(21)) * 20));
	const commitActivity = Math.min(20, Math.round((Math.log2(recentCommits + 1) / Math.log2(301)) * 20));

	let prScore = 0;
	if (pullRequests.total > 0) {
		const prCountScore = Math.min(8, Math.round((Math.log2(pullRequests.total + 1) / Math.log2(201)) * 8));
		const mergeRate = pullRequests.merged / pullRequests.total;
		const mergeScore = Math.round(mergeRate * 7);
		prScore = prCountScore + mergeScore;
	}
	const pullRequestsScore = Math.min(15, prScore);

	const communityImpact = Math.min(5, Math.round((Math.log2(user.followers + 1) / Math.log2(1001)) * 5));
	const codeDiversity = Math.min(10, Math.round((languages.size / 8) * 10));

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

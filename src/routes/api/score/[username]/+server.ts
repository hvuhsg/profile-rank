import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { fetchGitHubProfile } from '$lib/server/github';
import { calculateScore } from '$lib/server/scoring';
import { saveProfile, getProfile, getFreshProfile } from '$lib/server/db';

function profileToJson(profile: { username: string; name: string | null; avatar_url: string | null; bio: string | null; public_repos: number; followers: number; following: number; score: number; rank: string; breakdown: string; analyzed_at: string }, cached: boolean) {
	return {
		username: profile.username,
		name: profile.name,
		avatar_url: profile.avatar_url,
		bio: profile.bio,
		public_repos: profile.public_repos,
		followers: profile.followers,
		following: profile.following,
		score: profile.score,
		rank: profile.rank,
		breakdown: JSON.parse(profile.breakdown),
		analyzed_at: profile.analyzed_at,
		cached
	};
}

// GET — return cached score if available
export const GET: RequestHandler = async ({ params, platform }) => {
	const db = platform?.env?.DB;
	if (!db) throw error(500, 'Database not available');

	const profile = await getProfile(db, params.username);
	if (!profile) throw error(404, 'Profile not found. POST to analyze first.');

	return json(profileToJson(profile, true));
};

// POST — return cached result if <30 days old, otherwise re-analyze
export const POST: RequestHandler = async ({ params, platform }) => {
	const db = platform?.env?.DB;
	if (!db) throw error(500, 'Database not available');

	// Return cached result if analyzed within the last 30 days
	const cached = await getFreshProfile(db, params.username);
	if (cached) {
		return json(profileToJson(cached, true));
	}

	const token = platform?.env?.GITHUB_TOKEN;

	let githubProfile;
	try {
		githubProfile = await fetchGitHubProfile(params.username, token);
	} catch (e) {
		const message = e instanceof Error ? e.message : 'Failed to fetch GitHub profile';
		throw error(message.includes('not found') ? 404 : 502, message);
	}

	const breakdown = calculateScore(githubProfile);
	const saved = await saveProfile(db, params.username, githubProfile.user, breakdown, githubProfile.isOrg);

	return json(profileToJson(saved, false));
};

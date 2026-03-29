import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { fetchGitHubProfile } from '$lib/server/github';
import { calculateScore } from '$lib/server/scoring';
import { saveProfile, getProfile } from '$lib/server/db';

// GET — return cached score if available
export const GET: RequestHandler = async ({ params, platform }) => {
	const db = platform?.env?.DB;
	if (!db) throw error(500, 'Database not available');

	const profile = await getProfile(db, params.username);
	if (!profile) throw error(404, 'Profile not found. POST to analyze first.');

	return json({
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
		analyzed_at: profile.analyzed_at
	});
};

// POST — fetch from GitHub, score, and save
export const POST: RequestHandler = async ({ params, platform }) => {
	const db = platform?.env?.DB;
	if (!db) throw error(500, 'Database not available');

	const token = platform?.env?.GITHUB_TOKEN;

	let githubProfile;
	try {
		githubProfile = await fetchGitHubProfile(params.username, token);
	} catch (e) {
		const message = e instanceof Error ? e.message : 'Failed to fetch GitHub profile';
		throw error(message.includes('not found') ? 404 : 502, message);
	}

	const breakdown = calculateScore(githubProfile);
	const saved = await saveProfile(db, params.username, githubProfile.user, breakdown);

	return json({
		username: saved.username,
		name: saved.name,
		avatar_url: saved.avatar_url,
		bio: saved.bio,
		public_repos: saved.public_repos,
		followers: saved.followers,
		following: saved.following,
		score: saved.score,
		rank: saved.rank,
		breakdown: JSON.parse(saved.breakdown),
		analyzed_at: saved.analyzed_at
	});
};

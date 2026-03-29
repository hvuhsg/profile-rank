import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getProfile } from '$lib/server/db';

export const load: PageServerLoad = async ({ params, platform, url }) => {
	const db = platform?.env?.DB;
	if (!db) throw error(500, 'Database not available');

	const profile = await getProfile(db, params.username);
	if (!profile) throw error(404, 'Profile not found. Go back and analyze the profile first.');

	const cacheBust = new Date(profile.analyzed_at).getTime();

	return {
		profile: {
			...profile,
			breakdown: JSON.parse(profile.breakdown)
		},
		badgeUrl: `${url.origin}/api/badge/${params.username}?v=${cacheBust}`,
		origin: url.origin
	};
};

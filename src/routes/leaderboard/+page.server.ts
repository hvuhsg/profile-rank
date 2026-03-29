import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getTopProfiles } from '$lib/server/db';

export const load: PageServerLoad = async ({ platform }) => {
	const db = platform?.env?.DB;
	if (!db) throw error(500, 'Database not available');

	const profiles = await getTopProfiles(db, 50);
	return { profiles };
};

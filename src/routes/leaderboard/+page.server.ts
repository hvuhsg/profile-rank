import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getTopProfiles } from '$lib/server/db';

export const load: PageServerLoad = async ({ platform }) => {
	const db = platform?.env?.DB;
	if (!db) throw error(500, 'Database not available');

	const [users, orgs] = await Promise.all([
		getTopProfiles(db, 50, false),
		getTopProfiles(db, 50, true)
	]);

	return { users, orgs };
};

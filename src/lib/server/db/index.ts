import type { ScoreBreakdown } from '../scoring';

function generateId(): string {
	const bytes = new Uint8Array(18);
	crypto.getRandomValues(bytes);
	return Array.from(bytes, (b) => b.toString(36).padStart(2, '0'))
		.join('')
		.slice(0, 24);
}

export interface StoredProfile {
	id: string;
	username: string;
	avatar_url: string | null;
	name: string | null;
	bio: string | null;
	public_repos: number;
	followers: number;
	following: number;
	score: number;
	rank: string;
	breakdown: string;
	analyzed_at: string;
	is_org: number;
}

export async function saveProfile(
	db: D1Database,
	username: string,
	user: { avatar_url: string; name: string | null; bio: string | null; public_repos: number; followers: number; following: number },
	breakdown: ScoreBreakdown,
	isOrg: boolean
): Promise<StoredProfile> {
	const existing = await db
		.prepare('SELECT id FROM profiles WHERE username = ?')
		.bind(username.toLowerCase())
		.first<{ id: string }>();

	const breakdownJson = JSON.stringify(breakdown);
	const isOrgInt = isOrg ? 1 : 0;

	if (existing) {
		await db
			.prepare(
				`UPDATE profiles SET avatar_url = ?, name = ?, bio = ?, public_repos = ?, followers = ?, following = ?, score = ?, rank = ?, breakdown = ?, is_org = ?, analyzed_at = CURRENT_TIMESTAMP WHERE id = ?`
			)
			.bind(
				user.avatar_url,
				user.name,
				user.bio,
				user.public_repos,
				user.followers,
				user.following,
				breakdown.total,
				breakdown.rank,
				breakdownJson,
				isOrgInt,
				existing.id
			)
			.run();

		return (await db
			.prepare('SELECT * FROM profiles WHERE id = ?')
			.bind(existing.id)
			.first<StoredProfile>())!;
	}

	const id = generateId();
	await db
		.prepare(
			`INSERT INTO profiles (id, username, avatar_url, name, bio, public_repos, followers, following, score, rank, breakdown, is_org) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
		)
		.bind(
			id,
			username.toLowerCase(),
			user.avatar_url,
			user.name,
			user.bio,
			user.public_repos,
			user.followers,
			user.following,
			breakdown.total,
			breakdown.rank,
			breakdownJson,
			isOrgInt
		)
		.run();

	return (await db.prepare('SELECT * FROM profiles WHERE id = ?').bind(id).first<StoredProfile>())!;
}

export async function getProfile(db: D1Database, username: string): Promise<StoredProfile | null> {
	return await db
		.prepare('SELECT * FROM profiles WHERE username = ?')
		.bind(username.toLowerCase())
		.first<StoredProfile>() ?? null;
}

const CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export async function getFreshProfile(db: D1Database, username: string): Promise<StoredProfile | null> {
	const profile = await getProfile(db, username);
	if (!profile) return null;

	const analyzedAt = new Date(profile.analyzed_at + 'Z').getTime();
	if (Date.now() - analyzedAt > CACHE_MAX_AGE_MS) return null;

	return profile;
}

export async function getTopProfiles(db: D1Database, limit = 20, isOrg = false): Promise<StoredProfile[]> {
	const result = await db
		.prepare('SELECT * FROM profiles WHERE is_org = ? ORDER BY score DESC LIMIT ?')
		.bind(isOrg ? 1 : 0, limit)
		.all<StoredProfile>();
	return result.results;
}

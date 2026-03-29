import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getProfile, getFreshProfile, saveProfile } from '$lib/server/db';
import { fetchGitHubProfile } from '$lib/server/github';
import { calculateScore } from '$lib/server/scoring';

const RANK_COLORS: Record<string, string> = {
	S: '#FFD700',
	A: '#22C55E',
	B: '#3B82F6',
	C: '#A855F7',
	D: '#F97316',
	E: '#6B7280'
};

function escapeXml(str: string): string {
	return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function generateBadgeSvg(profile: {
	username: string;
	name: string | null;
	score: number;
	rank: string;
	public_repos: number;
	followers: number;
}): string {
	const color = RANK_COLORS[profile.rank] || '#6B7280';
	const displayName = escapeXml(profile.name || profile.username);
	const username = escapeXml(profile.username);

	const scoreText = `${profile.score}/100`;
	const scoreTextWidth = scoreText.length * 7; // approximate width of score text
	const barWidth = 352 - scoreTextWidth - 8; // full content width (400 - 24*2) minus text and gap
	const barFill = Math.round(barWidth * (profile.score / 100));

	return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="152" viewBox="0 0 400 152">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0D1117;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#161B22;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="rankGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${color};stop-opacity:1" />
      <stop offset="100%" style="stop-color:${color};stop-opacity:0.7" />
    </linearGradient>
  </defs>
  <rect width="400" height="152" rx="10" fill="url(#bg)" stroke="#30363D" stroke-width="1"/>

  <!-- Row 1: Name + handle + rank badge -->
  <text x="24" y="34" fill="#E6EDF3" font-family="Segoe UI, Ubuntu, sans-serif" font-size="16" font-weight="600">${displayName}</text>
  <text x="24" y="50" fill="#7D8590" font-family="Segoe UI, Ubuntu, sans-serif" font-size="12">@${username}</text>
  <circle cx="358" cy="36" r="18" fill="url(#rankGrad)" opacity="0.15"/>
  <circle cx="358" cy="36" r="18" fill="none" stroke="${color}" stroke-width="2"/>
  <text x="358" y="42" fill="${color}" font-family="Segoe UI, Ubuntu, sans-serif" font-size="16" font-weight="700" text-anchor="middle">${profile.rank}</text>

  <!-- Row 2: Score bar (full width) -->
  <rect x="24" y="66" width="${barWidth}" height="6" rx="3" fill="#21262D"/>
  <rect x="24" y="66" width="${barFill}" height="6" rx="3" fill="${color}"/>
  <text x="376" y="72" fill="${color}" font-family="Segoe UI, Ubuntu, sans-serif" font-size="12" font-weight="600" text-anchor="end">${scoreText}</text>

  <!-- Row 3: Stats -->
  <text x="24" y="96" fill="#7D8590" font-family="Segoe UI, Ubuntu, sans-serif" font-size="11">Repos</text>
  <text x="24" y="112" fill="#E6EDF3" font-family="Segoe UI, Ubuntu, sans-serif" font-size="15" font-weight="600">${profile.public_repos}</text>

  <text x="120" y="96" fill="#7D8590" font-family="Segoe UI, Ubuntu, sans-serif" font-size="11">Followers</text>
  <text x="120" y="112" fill="#E6EDF3" font-family="Segoe UI, Ubuntu, sans-serif" font-size="15" font-weight="600">${profile.followers}</text>

  <text x="224" y="96" fill="#7D8590" font-family="Segoe UI, Ubuntu, sans-serif" font-size="11">Score</text>
  <text x="224" y="112" fill="#E6EDF3" font-family="Segoe UI, Ubuntu, sans-serif" font-size="15" font-weight="600">${profile.score}</text>

  <!-- Footer -->
  <text x="24" y="140" fill="#484F58" font-family="Segoe UI, Ubuntu, sans-serif" font-size="10">github-ranker</text>
</svg>`;
}

export const GET: RequestHandler = async ({ params, platform }) => {
	const db = platform?.env?.DB;
	if (!db) throw error(500, 'Database not available');

	const token = platform?.env?.GITHUB_TOKEN;

	// Return fresh cached profile, or re-analyze if stale (>30 days)
	let profile = await getFreshProfile(db, params.username);

	if (!profile) {
		// Check if profile exists at all but is stale
		const stale = await getProfile(db, params.username);
		if (!stale) throw error(404, 'Profile not analyzed yet');

		// Re-analyze in the background-safe way
		try {
			const githubProfile = await fetchGitHubProfile(params.username, token);
			const breakdown = calculateScore(githubProfile);
			profile = await saveProfile(db, params.username, githubProfile.user, breakdown);
		} catch {
			// If re-analysis fails, serve stale data rather than erroring
			profile = stale;
		}
	}

	const svg = generateBadgeSvg(profile);

	return new Response(svg, {
		headers: {
			'Content-Type': 'image/svg+xml',
			'Cache-Control': 'public, max-age=3600'
		}
	});
};

<script lang="ts">
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();

	const { profile, badgeUrl, origin } = data;
	const breakdown = profile.breakdown;

	let copied = $state(false);

	const rankColors: Record<string, string> = {
		S: 'text-yellow-400',
		A: 'text-green-400',
		B: 'text-blue-400',
		C: 'text-purple-400',
		D: 'text-orange-400',
		E: 'text-gray-400'
	};

	const isOrg = !!profile.is_org;

	const categories = isOrg
		? [
				{ label: 'Stars', value: breakdown.stars, max: 30, color: 'bg-yellow-500' },
				{ label: 'Forks', value: breakdown.forks, max: 20, color: 'bg-blue-500' },
				{ label: 'Repo Quality', value: breakdown.repoQuality, max: 30, color: 'bg-emerald-500' },
				{ label: 'Community', value: breakdown.communityImpact, max: 10, color: 'bg-orange-500' },
				{ label: 'Code Diversity', value: breakdown.codeDiversity, max: 10, color: 'bg-cyan-500' }
			]
		: [
				{ label: 'Stars', value: breakdown.stars, max: 20, color: 'bg-yellow-500' },
				{ label: 'Forks', value: breakdown.forks, max: 10, color: 'bg-blue-500' },
				{ label: 'Repo Quality', value: breakdown.repoQuality, max: 20, color: 'bg-emerald-500' },
				{ label: 'Commit Activity', value: breakdown.commitActivity, max: 20, color: 'bg-purple-500' },
				{ label: 'Pull Requests', value: breakdown.pullRequests, max: 15, color: 'bg-pink-500' },
				{ label: 'Community', value: breakdown.communityImpact, max: 5, color: 'bg-orange-500' },
				{ label: 'Code Diversity', value: breakdown.codeDiversity, max: 10, color: 'bg-cyan-500' }
			];

	const badgeMarkdown = `[![GitHub Rank](${badgeUrl})](${origin}/profile/${profile.username})`;

	function copyBadge() {
		navigator.clipboard.writeText(badgeMarkdown);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<div class="space-y-8">
	<!-- Header -->
	<div class="flex items-start gap-6">
		{#if profile.avatar_url}
			<img
				src={profile.avatar_url}
				alt={profile.username}
				class="h-20 w-20 rounded-full border-2 border-gray-700"
			/>
		{/if}
		<div class="flex-1">
			<h1 class="text-3xl font-bold text-white">{profile.name || profile.username}</h1>
			<a href="https://github.com/{profile.username}" target="_blank" rel="noopener noreferrer" class="text-gray-400 hover:text-emerald-400 transition-colors">@{profile.username}</a>
			{#if profile.bio}
				<p class="mt-1 text-sm text-gray-500">{profile.bio}</p>
			{/if}
			<div class="mt-3 flex gap-6 text-sm text-gray-400">
				<span><strong class="text-white">{profile.public_repos}</strong> repos</span>
				<span><strong class="text-white">{profile.followers}</strong> followers</span>
				<span><strong class="text-white">{profile.following}</strong> following</span>
			</div>
		</div>
		<div class="text-center">
			<div class="text-6xl font-extrabold {rankColors[profile.rank] || 'text-gray-400'}">{profile.rank}</div>
			<div class="mt-1 text-2xl font-bold text-white">{profile.score}<span class="text-sm text-gray-500">/100</span></div>
		</div>
	</div>

	<!-- Score Breakdown -->
	<div class="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
		<h2 class="mb-4 text-lg font-semibold text-white">Score Breakdown</h2>
		<div class="space-y-4">
			{#each categories as cat}
				<div>
					<div class="mb-1 flex items-center justify-between text-sm">
						<span class="text-gray-400">{cat.label}</span>
						<span class="font-medium text-white">{cat.value}/{cat.max}</span>
					</div>
					<div class="h-2 rounded-full bg-gray-800">
						<div
							class="h-2 rounded-full {cat.color} transition-all"
							style="width: {(cat.value / cat.max) * 100}%"
						></div>
					</div>
				</div>
			{/each}
		</div>
	</div>

	<!-- Badge Section -->
	<div class="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
		<h2 class="mb-4 text-lg font-semibold text-white">Add to Your README</h2>
		<div class="mb-4 flex justify-center rounded-lg bg-gray-950 p-4">
			<img src={badgeUrl} alt="GitHub Rank Badge" class="max-w-full" />
		</div>
		<div class="flex items-center gap-2">
			<code class="flex-1 overflow-x-auto rounded-lg bg-gray-950 px-3 py-2 text-xs text-gray-300">
				{badgeMarkdown}
			</code>
			<button
				onclick={copyBadge}
				class="shrink-0 rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 transition-colors"
			>
				{copied ? 'Copied!' : 'Copy'}
			</button>
		</div>
	</div>

	<!-- Re-analyze -->
	<div class="text-center">
		<p class="mb-2 text-xs text-gray-500">
			Last analyzed: {new Date(profile.analyzed_at).toLocaleDateString()}
		</p>
		<a
			href="/"
			class="text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
		>
			&larr; Analyze another profile
		</a>
	</div>
</div>

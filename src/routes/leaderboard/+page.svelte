<script lang="ts">
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();

	let tab = $state<'users' | 'orgs'>('users');

	const rankColors: Record<string, string> = {
		S: 'text-yellow-400',
		A: 'text-green-400',
		B: 'text-blue-400',
		C: 'text-purple-400',
		D: 'text-orange-400',
		E: 'text-gray-400'
	};

	let profiles = $derived(tab === 'users' ? data.users : data.orgs);
</script>

<div>
	<h1 class="mb-6 text-3xl font-bold text-white">Leaderboard</h1>

	<div class="mb-6 flex gap-1 rounded-lg bg-gray-900 p-1 w-fit">
		<button
			onclick={() => tab = 'users'}
			class="rounded-md px-4 py-2 text-sm font-medium transition-colors {tab === 'users' ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-white'}"
		>
			Users
		</button>
		<button
			onclick={() => tab = 'orgs'}
			class="rounded-md px-4 py-2 text-sm font-medium transition-colors {tab === 'orgs' ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-white'}"
		>
			Organizations
		</button>
	</div>

	{#if profiles.length === 0}
		<p class="text-gray-400">
			No {tab === 'users' ? 'users' : 'organizations'} analyzed yet.
			<a href="/" class="text-emerald-400 hover:underline">Be the first!</a>
		</p>
	{:else}
		<div class="overflow-x-auto rounded-xl border border-gray-800">
			<table class="w-full text-left">
				<thead class="border-b border-gray-800 bg-gray-900/50">
					<tr>
						<th class="px-4 py-3 text-sm font-medium text-gray-400">#</th>
						<th class="px-4 py-3 text-sm font-medium text-gray-400">{tab === 'users' ? 'User' : 'Organization'}</th>
						<th class="px-4 py-3 text-sm font-medium text-gray-400">Score</th>
						<th class="px-4 py-3 text-sm font-medium text-gray-400">Rank</th>
						<th class="px-4 py-3 text-sm font-medium text-gray-400">Repos</th>
					</tr>
				</thead>
				<tbody>
					{#each profiles as profile, i}
						<tr class="border-b border-gray-800/50 hover:bg-gray-900/30 transition-colors">
							<td class="px-4 py-3 text-sm text-gray-500">{i + 1}</td>
							<td class="px-4 py-3">
								<a href="/profile/{profile.username}" class="flex items-center gap-3 hover:text-emerald-400 transition-colors">
									{#if profile.avatar_url}
										<img src={profile.avatar_url} alt="" class="h-8 w-8 rounded-full" />
									{/if}
									<div>
										<div class="font-medium text-white">{profile.name || profile.username}</div>
										<div class="text-xs text-gray-500">@{profile.username}</div>
									</div>
								</a>
							</td>
							<td class="px-4 py-3 font-semibold text-white">{profile.score}</td>
							<td class="px-4 py-3 text-lg font-bold {rankColors[profile.rank] || 'text-gray-400'}">{profile.rank}</td>
							<td class="px-4 py-3 text-sm text-gray-400">{profile.public_repos}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>

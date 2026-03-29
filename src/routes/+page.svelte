<script lang="ts">
	let username = $state('');
	let loading = $state(false);
	let errorMsg = $state('');

	function extractUsername(input: string): string {
		const trimmed = input.trim();
		const match = trimmed.match(/github\.com\/([a-zA-Z0-9\-]+)/);
		if (match) return match[1];
		return trimmed.replace(/^@/, '');
	}

	async function analyze() {
		const name = extractUsername(username);
		if (!name) {
			errorMsg = 'Please enter a GitHub username or profile URL';
			return;
		}

		loading = true;
		errorMsg = '';

		try {
			const res = await fetch(`/api/score/${encodeURIComponent(name)}`, { method: 'POST' });
			if (!res.ok) {
				const data = await res.json().catch(() => ({ message: 'Analysis failed' }));
				throw new Error(data.message || `Error: ${res.status}`);
			}
			window.location.href = `/profile/${name}`;
		} catch (e) {
			errorMsg = e instanceof Error ? e.message : 'Something went wrong';
		} finally {
			loading = false;
		}
	}
</script>

<div class="flex flex-col items-center pt-16 pb-12">
	<h1 class="mb-3 text-5xl font-extrabold tracking-tight">
		<span class="text-emerald-400">Rank</span> Your GitHub Profile
	</h1>
	<p class="mb-10 max-w-lg text-center text-lg text-gray-400">
		Enter a GitHub username or profile link to get a quality score based on repos, commits, pull requests, and community impact.
	</p>

	<form onsubmit={(e) => { e.preventDefault(); analyze(); }} class="flex w-full max-w-md gap-3">
		<input
			type="text"
			bind:value={username}
			placeholder="username or github.com/username"
			class="flex-1 rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 text-white placeholder-gray-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
			disabled={loading}
		/>
		<button
			type="submit"
			disabled={loading}
			class="rounded-lg bg-emerald-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed"
		>
			{loading ? 'Analyzing...' : 'Rank'}
		</button>
	</form>

	{#if errorMsg}
		<p class="mt-4 text-sm text-red-400">{errorMsg}</p>
	{/if}
</div>

<div class="mt-16 grid gap-6 sm:grid-cols-3">
	<div class="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
		<div class="mb-2 text-2xl">&#9733;</div>
		<h3 class="mb-1 font-semibold text-white">Repo Quality</h3>
		<p class="text-sm text-gray-400">Stars, forks, descriptions, licenses, and topics across your repositories.</p>
	</div>
	<div class="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
		<div class="mb-2 text-2xl">&#128200;</div>
		<h3 class="mb-1 font-semibold text-white">Activity</h3>
		<p class="text-sm text-gray-400">Recent commits, pull requests, and merge rate over the last 6 months.</p>
	</div>
	<div class="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
		<div class="mb-2 text-2xl">&#127941;</div>
		<h3 class="mb-1 font-semibold text-white">Profile Badge</h3>
		<p class="text-sm text-gray-400">Get an SVG badge for your README that shows your rank and score.</p>
	</div>
</div>

<script lang="ts">
	import '../app.css';
	let { children }: { children: any } = $props();
</script>

<div class="min-h-screen bg-gray-950 text-gray-100">
	<nav class="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm">
		<div class="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
			<a href="/" class="text-xl font-bold text-white">
				<span class="text-emerald-400">GitHub</span> Ranker
			</a>
			<a href="/leaderboard" class="text-sm text-gray-400 hover:text-white transition-colors">
				Leaderboard
			</a>
		</div>
	</nav>

	<main class="mx-auto max-w-4xl px-4 py-8">
		{@render children()}
	</main>

	<footer class="border-t border-gray-800 py-6 text-center text-sm text-gray-500">
		Rank your GitHub profile based on repo quality, activity, and community impact.
	</footer>
</div>

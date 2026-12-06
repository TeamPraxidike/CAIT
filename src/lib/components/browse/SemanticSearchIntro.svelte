<script lang="ts">
	import Icon from '@iconify/svelte';

	// Short explanation of semantic search on the browse page: shown in place of the results until the first search,
	// and inside "What is semantic search?" above the results afterwards (then without the title).
	export let showTitle: boolean = true;
</script>

<div class="flex flex-col gap-3 text-surface-700 dark:text-surface-200" data-testid="semantic-search-intro">
	{#if showTitle}
		<h2 class="flex items-center gap-2 text-lg font-semibold text-surface-900 dark:text-surface-50">
			<Icon icon="mdi:creation" width="20" class="text-primary-600 dark:text-primary-400" />
			Semantic search <sup class="text-xs font-normal text-surface-500">Beta</sup>
		</h2>
	{/if}
	<p>
		Semantic search looks for meaning, not exact words. It searches inside the files of published materials,
		so it can find a slide or notebook cell about your topic even if it uses different words than you typed.
	</p>
	<p class="text-sm text-surface-600 dark:text-surface-300">
		Try: <i>"python exercises"</i>
	</p>
</div>

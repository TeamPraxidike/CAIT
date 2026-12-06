<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import Icon from '@iconify/svelte';
	import type { PageType } from '$lib/util/frontendTypes';

	export let searchType: PageType;
	export let inputKeywords: string;
	const dispatch = createEventDispatcher();

	export let isSemanticActive: boolean = false;
	// Shows a semantic search on/off switch inside the bar (the browse page below lg; from lg its sidebar has the toggle)
	export let showSemanticToggle: boolean = false;
	// When set, the search is turned off and this text explains why (shown in the input). The semantic switch stays usable.
	export let disabledText: string | null = null;

	let inputField: HTMLInputElement;

	// Switching semantic search on puts the cursor in the input, so you can type the query right away.
	// Only with a mouse or trackpad: on touch screens focusing opens the on-screen keyboard, which the user didn't ask for.
	// (inputField is undefined during server rendering and before mount, so it is checked before window is used.)
	$: if (isSemanticActive && inputField && window.matchMedia('(pointer: fine)').matches) {
		inputField.focus();
	}

	const handleKeyDown = (event: KeyboardEvent) => {
		dispatch('press', { message: { searchType }, value: { inputKeywords } });
		if (event.key === 'Enter') {
			searchQuery();
			event.preventDefault();
		}
	};

	function searchQuery() {
		if (isSemanticActive) {
			dispatch('SemanticSearchQuery', { message: { searchType }, value: { inputKeywords } });
		} else {
			dispatch('SearchQuery', { message: { searchType }, value: { inputKeywords } });
		}
	}
</script>


<div
	class="w-full relative border border-surface-400 dark:border-surface-700 rounded-lg focus-within:ring-2
		   px-2
	       focus-within:ring-primary-300 dark:focus-within:ring-primary-700 focus-within:border-none flex items-center gap-2">
	<!-- Search icon button -->
	<button type="button" on:click={searchQuery} aria-label="Search publications with the selected query"
			disabled={disabledText !== null} class="disabled:cursor-not-allowed">
		<Icon icon="ci:search-magnifying-glass" class="size-5 text-surface-500 dark:text-surface-400 pt-0.5" />
	</button>
	<!-- Search input field: takes the free space (flex-1) and may shrink on narrow screens (min-w-0) -->
	<input type="text" bind:value={inputKeywords} on:keydown={handleKeyDown}
		   bind:this={inputField}
		   disabled={disabledText !== null} title={disabledText ?? undefined}
		   class="flex-1 min-w-0 rounded-lg border-none focus:ring-0 h-full disabled:cursor-not-allowed
				  dark:bg-surface-900 text-surface-800 dark:text-surface-100"
		   placeholder={disabledText ?? (isSemanticActive ? 'Search file contents…' : `Browse ${searchType}`)}>
	{#if showSemanticToggle}
		<button type="button"
				class="lg:hidden flex-none self-center flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium
					   {isSemanticActive
							? 'bg-primary-600 text-surface-50'
							: 'bg-surface-200 dark:bg-surface-700 text-surface-700 dark:text-surface-200'}"
				aria-pressed={isSemanticActive} aria-label="Semantic search"
				title="Semantic search: search inside file contents by meaning"
				on:click={() => isSemanticActive = !isSemanticActive}
				data-testid="semantic-toggle-inline">
			<Icon icon="mdi:creation" width="16" />
			<span class="hidden sm:inline">Semantic</span>
		</button>
	{/if}
</div>

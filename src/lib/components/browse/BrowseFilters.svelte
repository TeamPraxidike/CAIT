<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { SlideToggle } from '@skeletonlabs/skeleton';
	import DropdownSelect from '$lib/components/designSystem/DropdownSelect.svelte';
	import { BROWSABLE_PAGE_TYPES, PageType } from '$lib/util/frontendTypes';

	// The filters of the browse page. Used twice there: as the sidebar from lg, and inside the Filters modal below lg.
	// The selections are bound to the page's own variables, so both places show and change the same state.

	export let isSemanticActive: boolean;
	export let pageType: PageType;
	export let sortByText: string;
	export let selectedTags: string[];
	export let selectedPublisherIDs: string[];
	export let selectedTypes: string[];
	// typed text in the searchable dropdowns
	export let searchTags: string;
	export let searchPub: string;
	export let searchType: string;
	// true once something changed since the last search; enables the Search button
	export let searchActive: boolean;

	export let tags: string[];
	export let publishers: { id: string, content: string }[];
	export let sortOptions: string[];
	export let contentTypes: string[];
	// semantic search needs a logged-in user, so guests don't get the toggle
	export let showSemanticToggle: boolean = true;

	const dispatch = createEventDispatcher<{ search: void, reset: void, typeSelect: void }>();

	// TODO(CAI-XXX): people and courses can't be searched or filtered yet (no backend support), so only the Type is shown for them
	$: searchable = pageType !== PageType.PEOPLE && pageType !== PageType.COURSES;

	$: hasActiveFilters = selectedTags.length > 0 || selectedPublisherIDs.length > 0 || selectedTypes.length > 0;
	$: searchButtonBackground = searchActive ? 'bg-primary-600 hover:bg-opacity-75' : 'bg-surface-400';
</script>

<!-- the semantic toggle only shows in the sidebar (lg); below lg it is the switch inside the search bar (SearchBar showSemanticToggle) -->
{#if showSemanticToggle}
	<div class="hidden lg:flex">
		<div>
			<span>Semantic Search<sup class="text-xs text-gray-500">Beta</sup> </span> <br>
			<span class="text-surface-500 text-sm"><i>Semantically search over file contents</i></span>
		</div>
		<SlideToggle
			bind:checked={isSemanticActive}
			label="Semantic Search"
			class="mb-4"
			name="semantic-search"
			size="sm"
		/>
	</div>
{/if}

<DropdownSelect title="Type" multiselect={false} options={BROWSABLE_PAGE_TYPES}
				bind:selected={pageType} on:select={() => dispatch('typeSelect')} disabled={isSemanticActive}/>
{#if !searchable}
	<p class="mt-2 text-sm text-surface-600 dark:text-surface-400" data-testid="filters-unavailable">
		Search and filters aren't available for {pageType} yet.
	</p>
{:else}
	<DropdownSelect title="Sort By" multiselect={false} options={sortOptions}
					bind:selected={sortByText} on:select={() => searchActive = true} disabled={isSemanticActive}/>

	<DropdownSelect title="Tags" multiselect={true} options={tags}
					bind:selected={selectedTags} on:select={() => searchActive = true}
					disabled={isSemanticActive} searchable={true} maxHeight="12rem" bind:searchTerm={searchTags}/>
	<DropdownSelect title="Publisher" multiselect={true}
					options={publishers.map(x => x.id)}
					overwriteDisplays={publishers.map(x => x.content)}
					bind:selected={selectedPublisherIDs} on:select={() => searchActive = true}
					disabled={isSemanticActive} searchable={true} maxHeight="12rem" bind:searchTerm={searchPub}/>

	{#if pageType === PageType.MATERIALS}
		<DropdownSelect title="Content" multiselect={true} options={contentTypes}
						bind:selected={selectedTypes} on:select={() => searchActive = true}
						disabled={isSemanticActive} bind:searchTerm={searchType}/>
	{/if}

	<button class="w-full rounded-sm py-1.5 px-3 text-surface-100 shadow-lg {searchButtonBackground}"
			on:click={() => dispatch('search')} disabled="{!searchActive}">
		Search
	</button>
	{#if hasActiveFilters}
		<button
			class="w-full px-2 p-1 text-xs bg-primary-300 rounded-lg text-primary-50 hover:bg-opacity-75"
			on:click={() => dispatch('reset')}>
			Reset Filters
		</button>
	{/if}
{/if}

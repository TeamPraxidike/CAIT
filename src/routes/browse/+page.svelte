<script lang="ts">
	import { MaterialTypes, Meta, PublicationCard, SearchBar, UserProp } from '$lib';
	import { afterNavigate, goto } from '$app/navigation';
	// renamed: this page already has a `page` variable (the paginator's page number)
	import { page as pageStore } from '$app/stores';
	import type { PageServerData } from './$types';
	import type { Publication, User } from '@prisma/client';
	import { onMount } from 'svelte';
	import Icon from '@iconify/svelte';
	import {getToastStore, type PaginationSettings, Paginator, ProgressRadial, SlideToggle} from '@skeletonlabs/skeleton';
	import CourseCard from '$lib/components/CourseCard.svelte';
	import BrowseFilters from '$lib/components/browse/BrowseFilters.svelte';
	import SemanticSearchIntro from '$lib/components/browse/SemanticSearchIntro.svelte';
	import { BROWSABLE_PAGE_TYPES, PageType, toPageType } from '$lib/util/frontendTypes';
	import type { CourseWithProcessedProfilePic } from '../api/course-extended/+server';
	import type { SemanticSearchResult } from '../api/semanticsearch/+server';

	export let data: PageServerData;
	let searchWord: string = '';
	let materials: any[] = [];
	let circuits: any[] = [];
	let idsMat: any[] = [];
	let idsCirc: any[] = [];

	let amount = data.amount;
	let source = data.type === 'circuits' ? idsCirc : idsMat;
	$: paginationSettings.size = data.type === 'circuits' ? idsCirc.length : idsMat.length;


	let users: (User & { posts: Publication[], profilePicData: string })[] = [];
	let courses: CourseWithProcessedProfilePic[] = [];
	let tags = data.tags;
	let liked = data.liked as number[];
	let saved = data.saved.saved as number[];



	let pageType: PageType = toPageType(data.type);
	$: pageType = toPageType(data.type);
	let sortOptions: string[] = ['Most Recent', 'Most Liked', 'Oldest'];
	let sortByText = 'Sort By';
	let selectedDiff: ('Easy' | 'Medium' | 'Hard')[] = [];
	let selectedTags: string[] = [];

	let selectedPublisherIDs: string[] = [];//keeps track of selected users ids
	let allPublishersObjects: { id: string, content: string }[] = users.map((x: any) => ({
		id: x.id,
		content: (x.firstName + ' ' + x.lastName)
	}));

	let selectedTypes: string[] = [];
	let allTypes: string[] = MaterialTypes;

	let numberNodes: string;

	let searchTags = '';
	let searchPub = '';
	let searchType = '';

	// From lg the filters are the sidebar; below lg they open in a modal from the "Filters" button next to the search bar
	let filtersOpen = false;

	// Opens the filters <dialog> as a modal as soon as it is on the page (it only exists while the filters are open)
	function openAsModal(dialog: HTMLDialogElement) {
		dialog.showModal();
	}
	$: activeFilterCount = selectedTags.length + selectedPublisherIDs.length + selectedTypes.length;



	const resetFilters = () => {
		// Todo: discuss expected behaviour
		// page = 0;
		// amount = 9;
		// paginationSettings.page = 0;
		// paginationSettings.limit = amount;
		searchTags = '';
		searchPub = '';
		searchType = '';
		selectedTags = [];
		selectedTypes = [];
		selectedPublisherIDs = [];
		selectedDiff = [];
		searchActive=true;
	};

	let fetchPromise: Promise<any> | null = null;

	// TODO(CAI-268): the backend has no search for people and courses yet, so the search bar and filters are off for them.
	// Before, their searches went to /api/circuit and did nothing visible. Remove this once that issue is done.
	$: searchUnavailable = !isSemanticActive && (pageType === PageType.PEOPLE || pageType === PageType.COURSES);

	const onSearch = () => {
		// below lg the filter panel folds away again, so the results show right under the search bar
		filtersOpen = false;
		if (searchUnavailable) return;

		if (isSemanticActive) {
			onSemanticSearch();
		} else {
			fetchPromise = sendFiltersToAPI();
		}
	};

	let isSemanticActive = false;
	$: isSemanticActive = isSemanticActive;

	let lastPaginationType: PageType = pageType;
	// The browse type whose list is shown, or kept mounted but hidden while semantic search is on
	// (pageType is SEMANTIC then; lastPaginationType holds the type that was active before)
	$: listType = isSemanticActive ? lastPaginationType : pageType;

	$: if (isSemanticActive) {
		lastPaginationType = pageType
		pageType = PageType.SEMANTIC;
	}
	$: if (!isSemanticActive) {
		pageType = lastPaginationType;
	}

	let semanticPromise: Promise<SemanticSearchResult[]> | null = null;

	// Semantic search needs a logged-in user
	// If the session ends while it is on (e.g. logging out in another tab), it is switched off.
	$: isLoggedIn = !!$pageStore.data.session?.user;
	$: if (!isLoggedIn) isSemanticActive = false;

	const onSemanticSearch = () => {
		if (searchWord.trim() === '') return;
		semanticPromise = sendMessageToSemantic(searchWord);
	};

	async function sendMessageToSemantic(inputMessage: string): Promise<SemanticSearchResult[]> {
		searchActive = false;
		const messageToSend = inputMessage.trim();

		try {
			const response = await fetch('/api/semanticsearch', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({ message: messageToSend })
			});

			if (!response.ok) {
				throw new Error(`Semantic search failed (${response.status})`);
			}

			const rJson = await response.json();

			return rJson.results ?? [];
		} catch (error) {
			console.error('Error sending message:', error);
			showLoadError('the semantic search results');
			throw error;
		}
	}


	async function sendFiltersToAPI() {
		const request = ++latestRequest;
		searchActive = false;
		showBottomPaginator = false;
		const queryParams = new URLSearchParams({
			type: pageType
		});

		if (selectedPublisherIDs.length > 0) queryParams.set('publishers', selectedPublisherIDs.join(','));

		if (selectedDiff.length > 0) queryParams.set('difficulty', selectedDiff.join(','));
		if (selectedTags.length > 0) queryParams.set('tags', selectedTags.join(','));
		if (selectedTypes.length > 0) queryParams.set('types', selectedTypes.join(','));
		if (sortByText !== 'Most Recent') queryParams.set('sort', sortByText);
		if (searchWord !== '') queryParams.set('q', searchWord);
		if (numberNodes != undefined && Number.parseInt(numberNodes) !== 0) queryParams.set('limit', numberNodes);
		// the first page of results has the page size chosen in the paginator (the API defaults to 9)
		queryParams.set('amount', amount.toString());

		const s = pageType === PageType.MATERIALS ? 'material' : 'circuit';
		const url = `/api/${s}?${queryParams.toString()}`;
		// materials = [];
		// circuits = [];

		return fetch(url)
			.then(response => {
				if (!response.ok) {
					throw new Error('Network response was not ok');
				}
				return response.json();
			})
			.then(d => {
				if (request !== latestRequest) return;
				// Handle the response data from the API
				if (s === 'material') {
					materials = d.materials;
					idsMat = d.idsMat;
					source = idsMat
					loadFailed.materials = false;
				} else {
					circuits = d.circuits;
					idsCirc = d.idsCirc;
					source = idsCirc;
					loadFailed.circuits = false;
				}
				page = 0;
				paginationSettings.page = 0;
			})
			.catch(error => {
				console.error('There was a problem with the fetch operation:', error);
				if (request !== latestRequest) return;
				// the previous results stay; the Search button is enabled again so the user can retry
				searchActive = true;
				showLoadError('the search results');
			})
			.finally(() => {
				if (request === latestRequest) showBottomPaginator = true;
			});
	}

	// Every search or page load gets a number. A response is only used if no newer request started meanwhile,
	// otherwise a slow older response (e.g. page 2 after a quick click on page 3) would overwrite the newer one.
	let latestRequest = 0;

	const toastStore = getToastStore();

	// A failed load keeps the cards that were already shown and tells the user.
	// navigator.onLine is false when the browser has no network at all; other failures are on the server side.
	function showLoadError(what: string) {
		toastStore.trigger({
			message: navigator.onLine
				? `Could not load ${what}. Please try again later.`
				: `Could not load ${what}: you appear to be offline. Check your connection and try again.`,
			background: 'bg-error-200',
			classes: 'text-surface-900',
		});
	}

	let page = 0;
	// The bottom paginator is hidden while cards load (they are replaced by "Loading..."),
	// otherwise it jumps up under the loading text and back down when the cards arrive
	let showBottomPaginator = true;

	// The paginator updates its own page and page size before anything is fetched,
	// so on a failed load they are set back to match the cards that are still shown.
	function onPageChange(e: CustomEvent): void {
		const previousPage = page;
		page = e.detail;
		// materials = [];
		// circuits = [];
		fetchPromise = changePage(amount, page).then((loaded) => {
			if (!loaded) {
				page = previousPage;
				paginationSettings.page = previousPage;
				showLoadError('this page');
			}
		});
	}

	function onAmountChange(e: CustomEvent): void {
		const previousAmount = amount;
		const previousPage = page;
		// materials = [];
		// circuits = [];
		amount = e.detail;
		page = 0;
		// a new page size starts at the first page (the paginator itself only moves back when the page no longer exists)
		paginationSettings.page = 0;
		fetchPromise = changePage(amount, page).then((loaded) => {
			if (!loaded) {
				amount = previousAmount;
				page = previousPage;
				paginationSettings.limit = previousAmount;
				paginationSettings.page = previousPage;
				showLoadError('this page');
			}
		});
	}

	/**
	 * Fetches one page of publications.
	 * The paginator replaces the list with the chosen page; "Load more" (append) adds the next items after the ones shown.
	 * Resolves to false when loading failed (the cards shown stay as they were).
	 */
	async function changePage(amount: number, pageNum: number, append: boolean = false): Promise<boolean> {
		const request = ++latestRequest;
		showBottomPaginator = false;
		const ids = pageType === PageType.MATERIALS ? idsMat : idsCirc;
		const shown = pageType === PageType.MATERIALS ? materials.length : circuits.length;
		const start = append ? shown : pageNum * amount;
		const queryParams = new URLSearchParams({
			type: pageType,
			ids: ids.slice(start, start + amount).join(',')
		});

		if (sortByText !== 'Most Recent') queryParams.set('sort', sortByText);

		const s = pageType === PageType.MATERIALS ? 'material' : 'circuit';
		const url = `/api/publication/set?${queryParams.toString()}`;
		// materials = [];
		// circuits = [];
		//Make a GET request to the API
		return fetch(url)
			.then(response => {
				if (!response.ok) {
					throw new Error('Network response was not ok');
				}
				return response.json();
			})
			.then(data => {
				// an outdated response is dropped; it counts as "loaded" so nothing is reverted or reported for it
				if (request !== latestRequest) return true;
				if (s === 'material') {
					const fetched = data.publications.map(x => ({
						id: x.materials.id,
						publication: x,
						coverPicData: x.coverPicData,
						publisher: x.publisher,
						encapsulatingType: x.materials.encapsulatingType
					}));
					materials = append ? [...materials, ...fetched] : fetched;
				} else {
					const fetched = data.publications.map(x => ({
						id: x.circuit.id,
						publication: x,
						coverPicData: x.coverPicData,
						publisher: x.publisher
					}));
					circuits = append ? [...circuits, ...fetched] : fetched;
				}
				return true;
			})
			.catch(error => {
				console.error('There was a problem with the fetch operation:', error);
				return request !== latestRequest;
			})
			.finally(() => {
				if (request === latestRequest) showBottomPaginator = true;
			});
	}

	// Only materials and circuits are paginated; people and courses show everything at once
	$: isPaginated = pageType === PageType.MATERIALS || pageType === PageType.CIRCUITS;
	$: shownCount = pageType === PageType.CIRCUITS ? circuits.length : materials.length;
	$: totalCount = pageType === PageType.CIRCUITS ? idsCirc.length : idsMat.length;

	// "Load more" keeps its own loading state, so the cards already shown stay on screen while the next ones load
	let loadingMore = false;
	async function loadMore() {
		if (loadingMore) return;
		loadingMore = true;
		const loaded = await changePage(amount, 0, true);
		loadingMore = false;
		if (!loaded) showLoadError('more results');
	}

	// Phones (below sm, 640px) use "Load more", which adds to the list; from sm the paginator shows one page at a time.
	// When the width crosses sm (e.g. rotating a phone), start again from the first page so the list matches the control.
	onMount(() => {
		const smQuery = window.matchMedia('(min-width: 640px)');
		const backToFirstPage = () => {
			if (!isPaginated) return;
			page = 0;
			paginationSettings.page = 0;
			fetchPromise = changePage(amount, 0).then((loaded) => {
				if (!loaded) showLoadError('the first page');
			});
		};
		smQuery.addEventListener('change', backToFirstPage);
		return () => smQuery.removeEventListener('change', backToFirstPage);
	});

	// The bottom paginator only shows when the cards fill at least two rows.
	// How many cards fit in a row depends on the width (auto-fill below lg, 3 from lg), so ask the grid itself.
	let resultsGrid: HTMLElement;
	let columnCount = 1;
	onMount(() => {
		const countColumns = () => {
			// the used column sizes, e.g. "236px 236px 236px" for 3 columns
			columnCount = getComputedStyle(resultsGrid).gridTemplateColumns.split(' ').filter(Boolean).length;
		};
		const observer = new ResizeObserver(countColumns);
		observer.observe(resultsGrid);
		return () => observer.disconnect();
	});
	$: hasSecondRow = shownCount > columnCount;

	// The bottom paginator also takes you back to the top of the page, where the new page starts
	function onBottomPageChange(e: CustomEvent): void {
		onPageChange(e);
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}

	let searchActive = false;

	// const deleteFilters = (pageType: string) => {
	// 	if (pageType !== 'materials') {
	// 		page = 0;
	// 		amount = 9;
	// 		paginationSettings.page = 0;
	// 		paginationSettings.limit = amount;
	// 		selectedTags = [];
	// 		selectedTypes = [];
	// 		selectedPublisherIDs = [];
	// 		selectedDiff = [];
	// 	}
	// };
	//
	// $: deleteFilters(pageType);

	// Lists whose first load failed; they show a message instead of an empty page.
	// The server gives undefined for a list it could not load (see +page.server.ts).
	let loadFailed = { materials: false, circuits: false, people: false, courses: false };

	// Fills the page from the load function's data, as a fresh start: first page, no filters, no search word.
	// Runs when the page opens and after every navigation that stays on /browse (Type switch, header Browse links, back button).
	afterNavigate(() => {
		latestRequest++; // a search or page load still running belongs to the old list; its response is dropped
		fetchPromise = null; // show the lists from the new `data` ("Loading..." until they arrive)
		showBottomPaginator = true;
		isSemanticActive = false;
		filtersOpen = false;
		searchWord = '';
		resetFilters();
		searchActive = false; // resetFilters enables the Search button; nothing changed yet here
		amount = data.amount;
		page = 0;
		paginationSettings.limit = amount;
		paginationSettings.page = 0;
		loadFailed = { materials: false, circuits: false, people: false, courses: false };

		// Each list is filled on its own, so one failing API doesn't keep the other lists from showing
		data.users.then((usersData) => {
			if (!usersData) throw new Error('Users could not be loaded');
			users = usersData.users;
			allPublishersObjects = users.map((x: any) => ({
				id: x.id,
				content: (x.firstName + ' ' + x.lastName)
			}));
		}).catch(() => {
			users = [];
			loadFailed.people = true;
		});

		data.courses.then((coursesData) => {
			if (!coursesData) throw new Error('Courses could not be loaded');
			courses = coursesData;
		}).catch(() => {
			courses = [];
			loadFailed.courses = true;
		});

		const materialsLoaded = data.materials.then((matData) => {
			if (!matData) throw new Error('Materials could not be loaded');
			materials = matData.materials;
			idsMat = matData.idsMat;
			if (data.type !== 'circuits') source = idsMat;
		}).catch(() => {
			materials = [];
			idsMat = [];
			loadFailed.materials = true;
		});

		const circuitsLoaded = data.circuits.then((circData) => {
			if (!circData) throw new Error('Circuits could not be loaded');
			circuits = circData.circuits;
			idsCirc = circData.idsCirc;
			if (data.type === 'circuits') source = idsCirc;
		}).catch(() => {
			circuits = [];
			idsCirc = [];
			loadFailed.circuits = true;
		});

		// A tag from the URL (?tags=...) searches once the first lists are in, so they don't overwrite the search results.
		// fetchPromise is set right away, so "Loading..." shows until the search is done (no flash of the unfiltered list).
		if (data.selectedTag !== '') {
			searchActive = true;
			selectedTags = [data.selectedTag];
			fetchPromise = Promise.all([materialsLoaded, circuitsLoaded]).then(() => sendFiltersToAPI());
		}
	});

	let paginationSettings = {
		page: 0,
		limit: amount,
		size: source.length,
		// amounts: [4, 8, 12, 16, 32]
		amounts: [9, 18, 36]
	} satisfies PaginationSettings;

	/**
	 * Switches to another Type (materials, circuits, people, courses).
	 * The new URL runs the load again; afterNavigate then shows the new lists from the start.
	 */
	const switchToBrowsePage = () => {
		goto(`/browse/?type=${pageType}`);
	};
</script>

<Meta title="Browse" description="Browse CAIT publications - slides, videos, exam questions etc." type="website" />

<div class="col-span-full mt-6 lg:mt-24 mb-6 flex gap-2">
	<div class="flex-1 min-w-0">
		<SearchBar searchType={pageType} bind:isSemanticActive={isSemanticActive} bind:inputKeywords={searchWord}
				   showSemanticToggle={isLoggedIn}
				   disabledText={searchUnavailable ? `Search isn't available for ${pageType} yet` : null}
				   on:press={() => searchActive = true}
				   on:SearchQuery={onSearch} on:SemanticSearchQuery={onSemanticSearch} />
	</div>
	<!-- below lg: opens the filters modal. Disabled during semantic search, where the filters don't apply -->
	<button type="button"
			class="lg:hidden flex-none flex items-center gap-1 px-3 rounded-lg border text-sm
				   disabled:opacity-50 disabled:cursor-not-allowed
				   {!isSemanticActive && (filtersOpen || activeFilterCount > 0)
						? 'border-primary-500 text-primary-600 dark:text-primary-400'
						: 'border-surface-400 dark:border-surface-700 text-surface-700 dark:text-surface-200'}"
			aria-haspopup="dialog" aria-expanded={filtersOpen}
			disabled={isSemanticActive}
			title={isSemanticActive ? "Filters don't apply to semantic search" : undefined}
			on:click={() => filtersOpen = true}
			data-testid="filters-toggle">
		<Icon icon="mdi:tune-variant" width="18" />
		Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
	</button>
</div>

<!-- The page grid has 4 columns on phones, 8 from md and 12 from lg (generic/Grid.svelte),
     so the filters only sit next to the results from lg (3 + 9 of 12). Below lg they open in a modal (see below). -->
<div class="hidden lg:block lg:col-span-3" data-testid="filters-sidebar">
	<BrowseFilters bind:isSemanticActive bind:pageType bind:sortByText
				   bind:selectedTags bind:selectedPublisherIDs bind:selectedTypes
				   bind:searchTags bind:searchPub bind:searchType bind:searchActive
				   tags={tags.map(x => x.content)} publishers={allPublishersObjects} {sortOptions} contentTypes={allTypes}
				   showSemanticToggle={isLoggedIn}
				   on:search={onSearch} on:reset={resetFilters} on:typeSelect={switchToBrowsePage} />
</div>

<!-- Below lg: the Filters button opens the same filters in a modal. It only exists while open.
     A native <dialog> opened with showModal() gives the backdrop, Esc to close, focus kept inside,
     and shows above everything else (also the sticky header). -->
{#if filtersOpen}
	<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
	<!-- (the click only closes it when the backdrop is tapped; the keyboard closes it with Esc, built into <dialog>) -->
	<dialog use:openAsModal on:close={() => filtersOpen = false}
			on:click={(e) => { if (e.target === e.currentTarget) filtersOpen = false; }}
			aria-labelledby="filters-title" data-testid="filters-modal"
			class="w-[calc(100%-2rem)] max-w-md max-h-[85dvh] overflow-y-auto rounded-lg shadow-xl
				   bg-surface-50 dark:bg-surface-800 text-surface-900 dark:text-surface-50 backdrop:bg-surface-900/60">
		<div class="p-4">
			<div class="flex items-center justify-between mb-4">
				<h2 id="filters-title" class="text-lg font-semibold">Filters</h2>
				<button type="button" class="btn-icon btn-icon-sm" aria-label="Close filters"
						on:click={() => filtersOpen = false}>
					<Icon icon="mdi:close" width="20" />
				</button>
			</div>
			<BrowseFilters bind:isSemanticActive bind:pageType bind:sortByText
						   bind:selectedTags bind:selectedPublisherIDs bind:selectedTypes
						   bind:searchTags bind:searchPub bind:searchType bind:searchActive
						   tags={tags.map(x => x.content)} publishers={allPublishersObjects} {sortOptions} contentTypes={allTypes}
						   showSemanticToggle={isLoggedIn}
						   on:search={onSearch} on:reset={resetFilters} on:typeSelect={switchToBrowsePage} />
		</div>
	</dialog>
{/if}

<!-- below lg: as many columns as fit, each at least 14rem, so cards keep about their laptop width instead of stretching -->
<div bind:this={resultsGrid}
	 class="col-span-full lg:col-span-9 grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] lg:grid-cols-3 gap-2 auto-rows-min">
	{#if isPaginated}
		<!-- paginator from sm (phones get "Load more" at the bottom instead) -->
		<div class="col-span-full hidden sm:block" data-testid="paginator-top">
			<Paginator
				bind:settings={paginationSettings}
				showFirstLastButtons="{true}"
				showPreviousNextButtons="{true}"
				on:page={onPageChange} on:amount={onAmountChange}
				select="select w-auto min-w-0"
				class="!flex-row !space-y-0 gap-2 [&_.paginator-label]:w-auto"
			/>
		</div>
	{/if}
	<!-- The browse lists stay mounted while semantic search is on, only hidden (display: none), so switching back is
	     instant: no cards to create again. Otherwise display: contents, so the cards sit directly in this grid. -->
	<div class={isSemanticActive ? 'hidden' : 'contents'} data-testid="browse-results">
		{#if listType === PageType.MATERIALS}
			{#await fetchPromise || data.materials}
				<div class="flex flex-row gap-2">
					<p>Loading materials...</p>
					<ProgressRadial font={8} width="w-8" class="shrink-0" />
				</div>
			{:then materialsAwaited}
				{#if loadFailed.materials}
					<p class="col-span-full text-error-600 dark:text-error-400">Could not load materials. Please reload the page to try again.</p>
				{/if}
				{#each materials as material (material.id)}
	<!--				<PublicationCard extensions="{getExtensions(material)}"-->
					<PublicationCard imgSrc={material.coverPicData}
									 publication={material.publication}
									 liked={liked.includes(material.publication.id)}
									 saved={saved.includes(material.publication.id)}
									 materialType={material.encapsulatingType}
									 publisher={material.publisher}
									 className="col-span-1"
					/>
				{/each}
			{:catch _}
				<!--TODO: Change color-->
				<p style="color: red">Error while loading materials. Reload the page to try again</p>
			{/await}
		{:else if listType === PageType.PEOPLE}
			{#await fetchPromise || data.users}
				<div class="flex flex-row gap-2">
					<p>Loading users...</p>
					<ProgressRadial font={8} width="w-8" class="shrink-0" />
				</div>
			{:then _}
				{#if loadFailed.people}
					<p class="col-span-full text-error-600 dark:text-error-400">Could not load people. Please reload the page to try again.</p>
				{/if}
				{#each users as person (person.id)}
					<UserProp view="search" posts="{person.posts.length}"
							  className="col-span-1"
							  userPhotoUrl={person.profilePicData} role="Maintainer" user={person} />
				{/each}
			{:catch _}
				<!--TODO: Change color-->
				<p style="color: red">Error while loading users. Reload the page to try again</p>
			{/await}
		{:else if listType === PageType.CIRCUITS}
			{#await fetchPromise || data.circuits}
				<div class="flex flex-row gap-2">
					<p>Loading circuits...</p>
					<ProgressRadial font={8} width="w-8" class="shrink-0" />
				</div>
			{:then _}
				{#if loadFailed.circuits}
					<p class="col-span-full text-error-600 dark:text-error-400">Could not load circuits. Please reload the page to try again.</p>
				{/if}
				{#each circuits as circuit (circuit.id)}
					<PublicationCard publication="{circuit.publication}"
									 imgSrc={circuit.coverPicData}
									 liked={liked.includes(circuit.publication.id)}
									 saved={saved.includes(circuit.publication.id)}
									 publisher={circuit.publisher}
									 className="col-span-1"
					/>
				{/each}
			{:catch error}
				<!--TODO: Change color-->
				<p style="color: red">Error while loading circuits. Reload the page to try again</p>
			{/await}
		{:else if listType === PageType.COURSES}
			{#await fetchPromise || data.courses}
				<div class="flex flex-row gap-2">
					<p>Loading courses...</p>
					<ProgressRadial font={8} width="w-8" class="shrink-0" />
				</div>
			{:then _}
				{#if loadFailed.courses}
					<p class="col-span-full text-error-600 dark:text-error-400">Could not load courses. Please reload the page to try again.</p>
				{/if}
				{#each courses as course (course.id)}
					<CourseCard course={course}
							  className="col-span-1"
							  coursePhotoUrl={course.coverPic.data}
							  numPubs={course.publications.length}></CourseCard>
				
				{/each}
			{:catch _}
				<!--TODO: Change color-->
				<p style="color: red">Error while loading courses. Reload the page to try again</p>
			{/await}
		{/if}
	</div>

	{#if isSemanticActive}
		{#if semanticPromise !== null}
			<!-- the explanation stays available above the results, folded -->
			<details class="col-span-full text-sm" data-testid="semantic-search-about">
				<summary class="w-fit cursor-pointer text-primary-600 dark:text-primary-400">What is semantic search?</summary>
				<div class="mt-2">
					<SemanticSearchIntro showTitle={false} />
				</div>
			</details>
			{#await semanticPromise}
				<div class="flex flex-row gap-2">
					<p>Loading results...</p>
					<ProgressRadial font={8} width="w-8" class="shrink-0" />
				</div>
			{:then semanticResultsAwaited}
				{#each semanticResultsAwaited as message}
					<div
						class="col-span-full w-full flex flex-col gap-3 p-4 border border-surface-300 dark:border-surface-700 rounded-lg shadow bg-surface-100 dark:bg-surface-800">
						<div>
							<p class="text-sm text-surface-800 dark:text-surface-100 font-bold">Name of file:
								{message.fileTitle}
							</p>
							<p class="italic p-4 bg-gray-100 text-surface-600 dark:text-surface-300">
								"...{message.content}..."
							</p>
							<p class="text-xs text-surface-600 dark:text-surface-400 italic">
								You can find this file in:
							</p>
						</div>
						<div class="flex justify-between">
							<span>
								{message.publication.title} by {message.publisher.firstName} {message.publisher.lastName}
							</span>
							<a href="/{message.publisher.username}/{message.publication.id}"
							   class="text-primary-600 dark:text-primary-400 hover:underline">
								Go to publication
							</a>
						</div>
					</div>

				{:else}
					<p class="col-span-full text-center text-surface-600 dark:text-surface-400">
						No results found
					</p>

				{/each}

			{:catch error}
				<!--TODO: Change color-->
				<p style="color: red">Could not load the semantic search results. Please try again.</p>
			{/await}
		{:else}
			<!-- semantic search is on but nothing was searched yet: explain it instead of an empty page -->
			<div class="col-span-full p-4 rounded-lg border border-surface-300 dark:border-surface-700 bg-surface-100 dark:bg-surface-800">
				<SemanticSearchIntro />
			</div>
		{/if}
	{/if}

	{#if isPaginated && totalCount > 0}
		<!-- same paginator again under the results, from sm; the page size is only chosen at the top -->
		{#if showBottomPaginator && hasSecondRow}
			<div class="col-span-full hidden sm:block mt-2" data-testid="paginator-bottom">
				<Paginator
					bind:settings={paginationSettings}
					showFirstLastButtons="{true}"
					showPreviousNextButtons="{true}"
					on:page={onBottomPageChange}
					justify="justify-end"
					class="!flex-row !space-y-0 [&_.paginator-label]:hidden"
				/>
			</div>
		{/if}

		<!-- phones: add the next page under the cards instead of paging -->
		<div class="col-span-full sm:hidden flex flex-col items-center gap-2 mt-2" data-testid="load-more">
			<p class="text-sm text-surface-600 dark:text-surface-300">Showing {shownCount} of {totalCount}</p>
			{#if shownCount < totalCount}
				<button type="button" class="btn rounded-lg variant-filled-primary"
						on:click={loadMore} disabled={loadingMore}>
					{loadingMore ? 'Loading…' : 'Load more'}
				</button>
			{/if}
		</div>
	{/if}
</div>


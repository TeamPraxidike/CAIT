<script context="module" lang="ts">
	export type Contributor = {
		id: string;
		// used for the profile link; it can still be a generated uuid for some accounts, so it is not shown
		username: string;
		name: string;
		profilePicData?: string | null;
	};
</script>

<script lang="ts">
	import { getModalStore } from '@skeletonlabs/skeleton';
	import Icon from '@iconify/svelte';

	// Opened through the modal store by ContributorsPreview
	export let contributors: Contributor[] = [];

	const defaultProfilePicturePath = '/defaultProfilePic/profile.jpg';
	const modalStore = getModalStore();
</script>

<div class="card w-[min(28rem,calc(100vw-2rem))] max-h-[80vh] flex flex-col shadow-xl" data-testid="contributors-modal"
	 role="dialog" aria-modal="true" aria-labelledby="contributors-modal-title">
	<header class="flex items-center justify-between gap-4 p-4 border-b border-surface-200 dark:border-surface-600">
		<h3 id="contributors-modal-title" class="text-lg font-semibold">Contributors ({contributors.length})</h3>
		<button type="button" class="btn-icon w-10 h-10 hover:bg-surface-200 dark:hover:bg-surface-700"
				aria-label="Close" on:click={() => modalStore.close()}>
			<Icon icon="mdi:close" width="24" />
		</button>
	</header>

	<!-- the list scrolls inside the popup, so a long list never grows past the screen -->
	<ul class="flex flex-col gap-1 p-2 overflow-y-auto">
		{#each contributors as contributor (contributor.id)}
			<li>
				<!-- the popup stays open across page navigation, so close it when following a link -->
				<a href="/{contributor.username}" on:click={() => modalStore.close()}
				   class="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-200 dark:hover:bg-surface-600">
					<img src={contributor.profilePicData ? contributor.profilePicData : defaultProfilePicturePath}
						 alt="" class="w-8 h-8 rounded-full object-cover flex-none" />
					<span class="min-w-0 truncate" title={contributor.name}>{contributor.name}</span>
				</a>
			</li>
		{/each}
	</ul>
</div>

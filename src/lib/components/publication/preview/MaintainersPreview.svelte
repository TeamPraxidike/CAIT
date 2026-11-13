<script lang="ts">
	import { getModalStore } from '@skeletonlabs/skeleton';
	import type { User } from '@prisma/client';
	import type { Publication } from '$lib/database/db';
	import MaintainersModal from './MaintainersModal.svelte';

	// Shown instead of the maintainer cards when a publication has many maintainers.
	// One button: a row of avatars as a preview, opening a popup with every maintainer.
	export let maintainers: (User & { profilePicData: string | null })[] = [];
	export let subject: Publication | undefined = undefined;
	export let testId = 'maintainers-preview';

	const AVATARS_SHOWN = 4;
	const defaultProfilePicturePath = '/defaultProfilePic/profile.jpg';
	const modalStore = getModalStore();

	$: previewed = maintainers.slice(0, AVATARS_SHOWN);
	$: hiddenCount = maintainers.length - previewed.length;

	function openMaintainers() {
		modalStore.trigger({
			type: 'component',
			component: { ref: MaintainersModal, props: { maintainers, subject } }
		});
	}
</script>

<button type="button" data-testid={testId}
		class="card card-hover w-full min-w-0 flex flex-col items-center justify-center gap-2 p-2 rounded-lg bg-surface-50 dark:bg-surface-700 text-center"
		aria-haspopup="dialog"
		on:click={openMaintainers}>
	<!-- overlapping avatars, at most AVATARS_SHOWN plus a "+N" bubble, so the row stays narrow -->
	<div class="flex -space-x-3">
		{#each previewed as maintainer (maintainer.id)}
			<img src={maintainer.profilePicData ? maintainer.profilePicData : defaultProfilePicturePath}
				 alt="" class="w-9 h-9 rounded-full object-cover ring-2 ring-surface-50 dark:ring-surface-700" />
		{/each}
		{#if hiddenCount > 0}
			<span class="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold bg-surface-200 dark:bg-surface-600 text-surface-800 dark:text-surface-50 ring-2 ring-surface-50 dark:ring-surface-700">
				+{hiddenCount}
			</span>
		{/if}
	</div>
	<span class="text-sm font-medium text-primary-600">Show all maintainers ({maintainers.length})</span>
</button>

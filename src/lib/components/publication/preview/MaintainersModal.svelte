<script lang="ts">
	import { getModalStore } from '@skeletonlabs/skeleton';
	import Icon from '@iconify/svelte';
	import UserProp from '$lib/components/UserProp.svelte';
	import type { User } from '@prisma/client';
	import type { Publication } from '$lib/database/db';

	// Opened through the modal store by MaintainersPreview
	export let maintainers: (User & { profilePicData: string | null })[] = [];
	// the publication, passed on to the contact links
	export let subject: Publication | undefined = undefined;

	const modalStore = getModalStore();
</script>

<div class="card w-[min(32rem,calc(100vw-2rem))] max-h-[80vh] flex flex-col shadow-xl" data-testid="maintainers-modal"
	 role="dialog" aria-modal="true" aria-labelledby="maintainers-modal-title">
	<header class="flex items-center justify-between gap-4 p-4 border-b border-surface-200 dark:border-surface-600">
		<h3 id="maintainers-modal-title" class="text-lg font-semibold">Maintainers ({maintainers.length})</h3>
		<button type="button" class="btn-icon w-10 h-10 hover:bg-surface-200 dark:hover:bg-surface-700"
				aria-label="Close" on:click={() => modalStore.close()}>
			<Icon icon="mdi:close" width="24" />
		</button>
	</header>

	<!-- the list scrolls inside the popup, so a long list never grows past the screen -->
	<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 p-4 overflow-y-auto">
		{#each maintainers as maintainer (maintainer.id)}
			<UserProp role="Maintainer" userPhotoUrl={maintainer.profilePicData}
					  view="material" user={maintainer} {subject} />
		{/each}
	</div>
</div>

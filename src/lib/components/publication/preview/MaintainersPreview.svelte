<script lang="ts">
	import { getModalStore } from '@skeletonlabs/skeleton';
	import type { User } from '@prisma/client';
	import type { Publication } from '$lib/database/db';
	import AvatarStackButton from './AvatarStackButton.svelte';
	import MaintainersModal from './MaintainersModal.svelte';

	// Shown instead of the maintainer cards when a publication has many maintainers.
	// Opens a popup with every maintainer.
	export let maintainers: (User & { profilePicData: string | null })[] = [];
	export let subject: Publication | undefined = undefined;
	export let testId = 'maintainers-preview';

	const modalStore = getModalStore();

	function openMaintainers() {
		modalStore.trigger({
			type: 'component',
			component: { ref: MaintainersModal, props: { maintainers, subject } }
		});
	}
</script>

<AvatarStackButton people={maintainers} label="Show all maintainers ({maintainers.length})"
				   {testId} on:click={openMaintainers} />

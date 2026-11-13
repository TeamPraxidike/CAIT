<script lang="ts">
	import { getModalStore } from '@skeletonlabs/skeleton';
	import AvatarStackButton from './AvatarStackButton.svelte';
	import ContributorsModal from './ContributorsModal.svelte';
	import type { Contributor } from './ContributorsModal.svelte';

	// The people whose publications are used in a circuit. Opens a popup with all of them.
	export let contributors: Contributor[] = [];
	export let testId = 'contributors-preview';

	const modalStore = getModalStore();

	function openContributors() {
		modalStore.trigger({
			type: 'component',
			component: { ref: ContributorsModal, props: { contributors } }
		});
	}
</script>

<AvatarStackButton people={contributors} label="Show all contributors ({contributors.length})"
				   {testId} on:click={openContributors} />

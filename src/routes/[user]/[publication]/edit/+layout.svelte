<script lang="ts">
	import { page } from '$app/stores';
	import LargerScreensOnly from '$lib/components/generic/LargerScreensOnly.svelte';
</script>

<!-- editing is not available on phones -->
<LargerScreensOnly backHref="/{$page.params.user}/{$page.params.publication}" backLabel="Back to the publication">
	<slot />
</LargerScreensOnly>

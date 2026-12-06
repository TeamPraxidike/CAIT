<script lang="ts">
	import LargerScreensOnly from '$lib/components/generic/LargerScreensOnly.svelte';
</script>

<!-- publishing is not available on phones -->
<LargerScreensOnly>
	<slot />
</LargerScreensOnly>

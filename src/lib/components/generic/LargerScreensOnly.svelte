<script lang="ts">
	import Icon from '@iconify/svelte';

	// Wraps pages that don't work on phones (publishing, editing).
	// Below sm (640px) only the notice shows; from sm the page itself shows.
	export let backHref = '/browse';
	export let backLabel = 'Back to browse';
</script>

<div class="sm:hidden col-span-full my-16 flex flex-col items-center gap-4 text-center card p-6 rounded-lg"
	 data-testid="larger-screen-notice">
	<Icon icon="mdi:phone-rotate-landscape" width="48" class="text-primary-600" />
	<h1 class="text-xl font-semibold text-surface-900 dark:text-surface-50">Available on larger screens</h1>
	<p class="text-surface-700 dark:text-surface-200">
		Creating and editing publications needs more room than a phone held upright offers.
		Please try turning your phone sideways. If that is still too small, please use a tablet or a computer.
	</p>
	<a href={backHref} class="btn rounded-lg bg-primary-600 text-surface-50">{backLabel}</a>
</div>

<!-- display: contents, so the page keeps its place in the page grid as if this wrapper wasn't there -->
<div class="hidden sm:contents">
	<slot />
</div>

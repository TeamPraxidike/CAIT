<script lang="ts">
	// A compact button for a list of people that is too long to show on the page:
	// a row of overlapping avatars as a preview, plus a label. The parent decides what a click opens.
	export let people: { id: string; profilePicData?: string | null }[] = [];
	export let label: string;
	export let testId: string;

	const AVATARS_SHOWN = 4;
	const defaultProfilePicturePath = '/defaultProfilePic/profile.jpg';

	$: previewed = people.slice(0, AVATARS_SHOWN);
	$: hiddenCount = people.length - previewed.length;
</script>

<button type="button" data-testid={testId}
		class="card card-hover w-full min-w-0 flex flex-col items-center justify-center gap-2 p-2 rounded-lg bg-surface-50 dark:bg-surface-700 text-center"
		aria-haspopup="dialog"
		on:click>
	<!-- overlapping avatars, at most AVATARS_SHOWN plus a "+N" bubble, so the row stays narrow -->
	<div class="flex -space-x-3">
		{#each previewed as person (person.id)}
			<img src={person.profilePicData ? person.profilePicData : defaultProfilePicturePath}
				 alt="" class="w-9 h-9 rounded-full object-cover ring-2 ring-surface-50 dark:ring-surface-700" />
		{/each}
		{#if hiddenCount > 0}
			<span class="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold bg-surface-200 dark:bg-surface-600 text-surface-800 dark:text-surface-50 ring-2 ring-surface-50 dark:ring-surface-700">
				+{hiddenCount}
			</span>
		{/if}
	</div>
	<span class="text-sm font-medium text-primary-600">{label}</span>
</button>

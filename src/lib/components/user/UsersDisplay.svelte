<script lang="ts">
	import { type UserSanitizedWithProfilePicData } from '$lib';
	import { onMount } from 'svelte';

	export let users: UserSanitizedWithProfilePicData[] = [];

	const defaultProfilePicturePath = '/defaultProfilePic/profile.jpg';

	// Group users into pairs for mobile scrolling
	const groupedUsers: UserSanitizedWithProfilePicData[][] = [];
	for (let i = 0; i < users.length; i += 2) {
		groupedUsers.push(users.slice(i, i + 2));
	}

	let scrollContainer: HTMLDivElement;

	// Mobile only: the pairs are swipe pages and move on by themselves every few seconds.
	onMount(() => {
		if (!scrollContainer || groupedUsers.length < 2) return;
		// moving content the user did not ask for: skip it when the system asks for less motion
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		const AUTO_SCROLL_MS = 5000;
		// how long to wait after the user's last touch/scroll before moving on our own again
		const RESUME_AFTER_MS = 8000;
		let pausedUntil = 0;
		let hovering = false;

		const pause = () => (pausedUntil = Date.now() + RESUME_AFTER_MS);
		const onPointerEnter = (event: PointerEvent) => (hovering = event.pointerType === 'mouse');
		const onPointerLeave = () => (hovering = false);

		// the page closest to the current scroll position, so a manual swipe is taken into account
		const currentPage = (pages: HTMLElement[]) => {
			const left = scrollContainer.scrollLeft;
			let closest = 0;
			for (let i = 1; i < pages.length; i++) {
				if (Math.abs(pages[i].offsetLeft - left) < Math.abs(pages[closest].offsetLeft - left)) closest = i;
			}
			return closest;
		};

		const autoScroll = () => {
			// from md up the users are a grid with nothing to scroll
			if (scrollContainer.scrollWidth <= scrollContainer.clientWidth) return;
			if (hovering || Date.now() < pausedUntil) return;

			const pages = Array.from(scrollContainer.children) as HTMLElement[];
			const next = (currentPage(pages) + 1) % pages.length;
			// offsetLeft is measured from the container, which is `relative`
			scrollContainer.scrollTo({ left: pages[next].offsetLeft, behavior: 'smooth' });
		};

		scrollContainer.addEventListener('pointerdown', pause, { passive: true });
		scrollContainer.addEventListener('wheel', pause, { passive: true });
		scrollContainer.addEventListener('pointerenter', onPointerEnter);
		scrollContainer.addEventListener('pointerleave', onPointerLeave);
		const interval = setInterval(autoScroll, AUTO_SCROLL_MS);

		// keep our own reference: bind:this can already be null when the cleanup runs
		const container = scrollContainer;
		return () => {
			clearInterval(interval);
			container.removeEventListener('pointerdown', pause);
			container.removeEventListener('wheel', pause);
			container.removeEventListener('pointerenter', onPointerEnter);
			container.removeEventListener('pointerleave', onPointerLeave);
		};
	});
</script>

<!-- Use full width/height and tighter vertical spacing so the parent container controls layout -->
<div class="w-full h-full flex flex-col gap-4 my-0">
	<span class="text-lg md:text-3xl font-extrabold tracking-tight text-surface-900 dark:text-surface-100 mb-2">Biggest Contributors to CAIT</span>

	{#if users.length === 0}
		<p class="text-sm text-surface-600 dark:text-surface-300">No contributors yet.</p>
	{/if}

	<!-- horizontal scroll with paired columns on mobile, 2-column grid on md+ -->
	<div bind:this={scrollContainer} class="relative w-full flex md:grid md:grid-cols-2 gap-4 overflow-x-auto pb-2 md:pb-0 snap-x snap-mandatory scrollbar-hide">
		{#each groupedUsers as pair}
			<!-- on mobile a pair is one swipe page; from md up the wrapper drops out of the layout
			     (display: contents), so the users fill the grid in order: 1 2 / 3 4 -->
			<div class="w-full flex-shrink-0 flex flex-col gap-4 snap-center md:contents">
				{#each pair as user}
					<div class="w-full flex items-center gap-3 rounded-lg bg-surface-50 dark:bg-surface-800 p-3 md:p-4 shadow-md border border-surface-200 min-h-[72px]">
						<!-- alt is empty: the name is right next to it -->
						<img src={user.profilePicData ? user.profilePicData : defaultProfilePicturePath} alt=""
							 class="w-14 h-14 md:w-16 md:h-16 rounded-full object-cover flex-none" />
						<div class="flex flex-col flex-1 min-w-0">
							<span class="text-base md:text-xl font-semibold text-surface-900 dark:text-surface-100 truncate">{user.firstName} {user.lastName}</span>
							<!-- wraps under the name when the card gets narrow -->
							<div class="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
								<span class="text-sm text-surface-700 dark:text-surface-300">Reputation</span>
								<span class="inline-flex items-center justify-center px-3 py-1 rounded-full bg-primary-600 text-white text-sm md:text-base font-semibold">{user.reputation}</span>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/each}
	</div>
</div>

<style>
	:global(.scrollbar-hide) {
		-ms-overflow-style: none; /* IE and Edge */
		scrollbar-width: none; /* Firefox */
	}

	:global(.scrollbar-hide::-webkit-scrollbar) {
		display: none; /* Chrome, Safari and Opera */
	}
</style>

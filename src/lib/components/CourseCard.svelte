<script lang="ts">
	import { createEventDispatcher, onMount } from 'svelte';
	import { countTagsThatFit } from '$lib/util/tags';
	import type { PopupSettings } from '@skeletonlabs/skeleton';
	import LevelIcon from './publication/card/LevelIcon.svelte';
	import { Tag } from '$lib';
	import type { CourseWithProcessedProfilePic } from '../../routes/api/course-extended/+server';
	import { fly } from 'svelte/transition';
	import BrowseCardShell from './BrowseCardShell.svelte';

	// data coming in
	// export let item: any;
	// export let view: 'home' | 'publish' | 'material' | 'search';
	export let course: CourseWithProcessedProfilePic;
	export let className: string = 'col-span-4 lg:col-span-3 3xl:col-span-2';
	export let coursePhotoUrl: string | null;
	export let numPubs: number = NaN;

	const defaultCoursePicturePath = '/defaultCoverPic/assignment.jpg';
	const defaultProfilePicturePath = '/defaultProfilePic/profile.jpg';
	const randomNumber = Math.floor(Math.random() * 1000);
	let hoverName = '' + course.courseName + randomNumber;

	// The card shows one maintainer. A course can be left without any when its only maintainer deleted their account.
	$: maintainer = course.maintainers[0];

	let isHoveredPfp = false;
	let pfpElement: HTMLDivElement;
	const handlePfpHover = () => (isHoveredPfp = !isHoveredPfp);

	// The learning objectives show as many as fit on one line. The tags report their widths and the row its own
	// size (both through ResizeObservers), and the count follows whenever either changes.
	let tagWidths: number[] = course.learningObjectives.map(() => 0);
	let tagRowRect: DOMRectReadOnly | undefined;
	$: maxTags = tagRowRect ? countTagsThatFit(tagWidths, tagRowRect.width) : course.learningObjectives.length;

	onMount(() => {
		if (pfpElement) {
			pfpElement.addEventListener('mouseenter', handlePfpHover);
			pfpElement.addEventListener('mouseleave', handlePfpHover);
			return () => {
				if (pfpElement) {
					pfpElement.removeEventListener(
						'mouseenter',
						handlePfpHover,
					);
					pfpElement.removeEventListener(
						'mouseleave',
						handlePfpHover,
					);
				}
			};
		}
	});

	const popupHoverTop: PopupSettings = {
		event: 'hover',
		target: hoverName,
		placement: 'top',
		middleware: {
			offset: 2,
		},
	};

	// Assures currently displayed tab is 0 (materials/circuit)
	const resetTab = () => {
		dispatch('resetTab', { tabValue: 0 });
	};

	// events going out
	const dispatch = createEventDispatcher();

	// function open() {
	// 	dispatch('open', { id: item?.id });
	// }
</script>

<!-- markup -->
<!-- {#if view === "search"} -->

<BrowseCardShell
	className={className}
	forArrow={false}
	href={`/courses/${course.courseName}`}
	titleText={course.courseName}
	description="Contains {numPubs} {numPubs == 1 ? 'item' : 'items'}"
	onCoverClick={resetTab}>
	
	<img
		slot="cover"
		draggable="false"
		class="w-full h-full object-cover rounded-t-lg hover:shadow-md select-none"
		src={coursePhotoUrl ?? defaultCoursePicturePath}
		alt="Course Profile" />



	<div
		slot="icons"
		class="flex gap-2">
		<div class="self-center">
			<LevelIcon level={course.educationalLevel} />
		</div>
	</div>


	
	<div
		slot="tags"
		bind:contentRect={tagRowRect}
		class="flex w-full mt-2 gap-1 flex-nowrap overflow-visible">
		<div class="flex gap-1 relative">
			{#each course.learningObjectives.slice(0, maxTags) as tag, i}
				<Tag
					bind:width={tagWidths[i]}
					tagText={tag}
					removable={false} />
			{/each}
		</div>
	</div>

	<div slot="interaction-buttons" class="flex gap-2 items-center">
		<a
			href="/courses/{course.courseName}"
			class="py-1 px-4 bg-surface-700 text-surface-50 rounded-lg hover:bg-opacity-85"
			on:click={resetTab}>View</a>
	</div>

	<div slot="user-pfp" bind:this={pfpElement} class="relative inline-flex items-center">
		{#if maintainer}
			<a href="/{maintainer.username}" class="flex-none">
				<img
					class="w-5 h-5 md:w-6 md:h-6 rounded-full border object-cover"
					src={maintainer.profilePicData ? maintainer.profilePicData : defaultProfilePicturePath}
					alt="{maintainer.firstName} {maintainer.lastName}" />
			</a>
			{#if isHoveredPfp}
				<div
					class="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 whitespace-nowrap bg-surface-50 dark:bg-surface-800 shadow-md p-2 rounded-lg flex gap-2 items-center"
					style="z-index: 9999;"
					transition:fly={{ y: 8, duration: 400 }}>
					<div class="flex flex-col items-center">
						<p>{maintainer.firstName} {maintainer.lastName}</p>
					</div>
				</div>
			{/if}
		{/if}
	</div>

</BrowseCardShell>
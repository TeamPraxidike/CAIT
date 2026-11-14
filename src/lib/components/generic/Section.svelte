<script lang="ts">
    import Icon from "@iconify/svelte";
	import type { UserSanitizedWithProfilePicData } from '$lib';
	import UsersDisplay from '$lib/components/user/UsersDisplay.svelte';

    export let title: string;
    export let subtitle: string;
    export let description: string;
    export let colour = 'text-surface-700';
    export let onAbout = false;
    export let img = '';
    // side by side (lg+): put the visual on the left instead of the right
    export let reverse = false;
    export let iconList = false;
	// allow null so TypeScript won't complain when no users are passed
	export let userList: UserSanitizedWithProfilePicData[] | null = null;

	// a wide image (like a diagram) needs more room than a square one
	export let isImageWider = false;

	// Below lg the text and the visual are stacked and the visual is capped, so it does not stretch
	// across the whole page. From lg they sit side by side and the visual has a fixed size.
	$: visualClass = userList
		? 'w-full lg:w-3/5'
		: $$slots.visual
			? 'w-full max-w-sm mx-auto lg:mx-0 lg:w-80'
			: isImageWider
				? 'w-full max-w-3xl mx-auto lg:mx-0 lg:w-1/2'
				: 'w-full max-w-md mx-auto lg:mx-0 lg:w-1/3';


    const icons = ["akar-icons:video", "icon-park-solid:notes", "material-symbols:assignment", "mdi:presentation", "healthicons:i-exam-multiple-choice", "mage:dots-horizontal-circle"]
    const types = ["Video", "Lecture Notes", "Assignment", "Slides", "Exam Questions", "Other"]
</script>


<div class="flex flex-col gap-6 {reverse ? 'lg:flex-row-reverse' : 'lg:flex-row'} lg:items-center lg:gap-12 {colour}">
    <div class="flex flex-col gap-2 min-w-0 lg:flex-1">
        <div class="gap-4">
            <div class="gap-2">
                <span class="mb-1 text-surface-800 dark:text-surface-100 text-sm font-light">{subtitle}</span>
                <h3 class="mb-2 font-semibold text-surface-800 dark:text-surface-100 text-xl">{title}</h3>
            </div>
            <p class="text-surface-700 dark:text-surface-200">{description}</p>
        </div>

        {#if iconList}
            <div class="gap-32">
                <p class="text-surface-600">Material publications can be of several types:</p>
                <div>
                    {#each icons as icon, i}
                        <div class="flex flex-row">
                            <Icon icon={icon} class="self-center text-xl text-primary-500"/>
                            <p class="ml-2 text-surface-600"> - {types[i]}</p>
                        </div>
                    {/each}
                </div>
            </div>
        {/if}

        {#if !onAbout}
        <a href={`/about`} class="font-bold xl:font-extrabold underline underline-offset-4 max-md:text-[12px]
            dark:text-surface-100">
            Go to
        </a>
            {/if}
    </div>

	<div class="{visualClass} flex-none flex items-center justify-center">
		{#if userList}
			<div class="w-full bg-surface-50 dark:bg-surface-800 p-4 rounded-lg shadow-md min-h-[180px]">
				<!-- UsersDisplay should fill the wrapper -->
				<UsersDisplay users={userList} />
			</div>
		{:else if $$slots.visual}
			<slot name="visual" />
		{:else}
			<img src={img} alt={title} class="w-full rounded-lg object-cover" />
		{/if}
	</div>
</div>

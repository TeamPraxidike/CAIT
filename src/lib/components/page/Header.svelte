<script lang="ts">
    import { UserMenu } from '$lib';
    import { popup, type PopupSettings } from '@skeletonlabs/skeleton';
    import { page, navigating } from '$app/stores';
    import { afterNavigate } from '$app/navigation';
    import { browser } from '$app/environment';
    import { onDestroy, onMount } from 'svelte';
    import Icon from '@iconify/svelte';
    import { slide } from 'svelte/transition';
    import { quartOut } from 'svelte/easing';
    import type { SupabaseClient } from '@supabase/supabase-js';
    import type { User } from '@prisma/client';

    export let supabase: SupabaseClient;
    export let loggedUser: User & { profilePicData: string }

    type NavOption = {
        text: string;
        link: string;
        dropDown?: NavOption[];
    }
    const navOptions : NavOption[] = [
        { text: 'Home', link: '/' },
        // same order as the Type dropdown on the browse page (BROWSABLE_PAGE_TYPES)
        { text: 'Browse', link: '/browse?type=materials', dropDown: [
            {text: 'Materials', link: '/browse?type=materials'},
            {text: 'Circuits', link: '/browse?type=circuits'},
            {text: "People", link: '/browse?type=people'},
            {text: "Courses", link: '/browse?type=courses'}
        ]},
        { text: 'About', link: '/about' },
    ]

    const requestFeatureUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSfB_sNXSN1K-pun8c_wJDsEvVWxl9XShATj04fVpAyXiJT-9A/viewform';
    const buttonClass = 'btn whitespace-nowrap rounded-lg py-1 lg:py-1.5 px-2 lg:px-3 text-surface-50 hover:opacity-60 transition duration-400';
    // nav links: a line grows under the text on hover/focus (the link's parent needs the `group` class)
    const navUnderlineClass = 'bg-left-bottom bg-gradient-to-r from-primary-400 to-primary-400 bg-[length:0%_2px] bg-no-repeat transition-all duration-300 ease-in group-hover:bg-[length:100%_2px] group-focus-within:bg-[length:100%_2px]';
    // From md the hat logo and "Home" are one link (left of the nav), so the nav lists everything else
    const desktopNavOptions = navOptions.filter((opt) => opt.link !== '/');

    // phone menu: page links (bigger text for the main ones) and the full-width buttons at the bottom
    const menuLinkClass = 'flex justify-between items-center p-3 rounded-lg text-surface-800 dark:text-surface-50 hover:bg-surface-200 dark:hover:bg-surface-700';
    const menuButtonClass = 'btn flex-1 justify-center whitespace-nowrap rounded-lg py-2.5 text-base text-surface-50 hover:opacity-60 transition';

    const popupHover: PopupSettings = {
        event: 'click',
        target: 'popupHover',
        placement: 'bottom'
    };

    // The phone menu (below md): the hamburger opens it over the page, right under the header
    let menuOpen = false;
    const toggleMenu = () => menuOpen = !menuOpen;

    // Closes after every navigation: the menu's own links, the user menu's links, the back button.
    // A link whose "Data will be lost" confirm is cancelled doesn't navigate, so the menu stays open then.
    afterNavigate(() => {
        menuOpen = false;
    });

    const closeOnEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') menuOpen = false;
    };

    // From md the menu isn't used (the header shows everything), so it closes when the screen gets that wide
    onMount(() => {
        const mdQuery = window.matchMedia('(min-width: 768px)');
        const closeFromMd = (event: MediaQueryListEvent) => {
            if (event.matches) menuOpen = false;
        };
        mdQuery.addEventListener('change', closeFromMd);
        return () => mdQuery.removeEventListener('change', closeFromMd);
    });

    // While the menu is open the page behind it doesn't scroll
    $: if (browser) {
        document.body.classList.toggle('overflow-hidden', menuOpen);
    }

    // (onDestroy also runs during server rendering, where there is no document)
    onDestroy(() => {
        if (browser) {
            document.body.classList.remove('overflow-hidden');
        }
    });

    const confirmPublishReset = (event: MouseEvent) => {
        const url = $page.url.pathname;
        if(url.includes('edit')){
            const confirmation = confirm('Data will be lost. Are you sure you want to proceed?');
            if (!confirmation) {
                event.preventDefault();
                return;
            }

        }
    }

    const defaultProfilePicturePath = "/defaultProfilePic/profile.jpg"

    let progress = 0;
    let progressBarVisible = false;
    let enterEndingInterval = true;
    let progressBarColor = '#00A6D6'
    let progressInterval: any = null;

    const DURATION_MS = 2500;
    const PLACEHOLDER_PROGRESS = 40;

    function hideProgressBar(){
        enterEndingInterval = false;

        clearInterval(progressInterval);

        setTimeout(() => {
            progressBarColor = 'transparent';
        }, 200)

        setTimeout(() => {
            progress = 0;
        }, 200)

        setTimeout(() => {
            progressBarColor = '#00A6D6';
            progressBarVisible = false;
            enterEndingInterval = true;
        }, 800);
    }

    $: if ($navigating && $navigating.complete !== null && !progressBarVisible) {

        progressBarVisible = true;
        progress = 0;

        clearInterval(progressInterval);

        progressInterval = window.setInterval(() => {
            progress = Math.min(progress + 1, PLACEHOLDER_PROGRESS);
        }, DURATION_MS / PLACEHOLDER_PROGRESS);

        $navigating.complete.then(() => {
            clearInterval(progressInterval);
            progressInterval = window.setInterval(() => {
                progress = Math.min(progress + 1, 100);

                if (progress === 100 && enterEndingInterval) {
                    hideProgressBar();
                }
            }, 3);
        // if navigation is cancelled or fails, hide the bar immediately.
        }).catch(() => {
            hideProgressBar();
        });
    }
</script>

<svelte:window on:keydown={closeOnEscape} />

<header class="sticky top-0 z-[2000] w-full">
    <div class="w-full shadow-lg dark:bg-surface-900 bg-surface-50 border-b border-surface-300 dark:border-surface-50 md:border-none">
        <!--   Progress Bar     -->
        <!-- apparently there is a component for this in Skeleton... TODO? (https://v2.skeleton.dev/components/progress-bars) -->
        <div class="progress-bar-container">
            <div class="progress-bar-meter" style="width: {progress}%; background-color: {progressBarColor};"></div>
        </div>

        <!-- One row: logo (fixed size), nav (takes the free space), actions (fixed size); below md: logo and hamburger -->
        <!-- the row's gaps match the nav's, so "Home" (part of the logo link) is as far from Browse as Browse from About -->
        <div class="flex items-center gap-4 md:gap-6 lg:gap-12 h-14 md:h-16 mx-4 md:mx-8 lg:mx-16 xl:mx-32 2xl:mx-56">
            <!-- below md the CAIT text logo, from md the hat logo with "Home" next to it, as one link.
                 Fixed heights and max-w-none: the width follows from the image, so it is never squeezed
                 (Tailwind gives every img max-width: 100%) -->
            <a href="/" class="group flex-none flex items-center gap-2 text-surface-800 dark:text-surface-50" on:click={confirmPublishReset}>
                <enhanced:img class="md:hidden h-8 w-auto max-w-none" src="/static/images/home/caitText.png" alt="CAIT Logo"/>
                <!-- empty alt: from md the link's name is "Home" -->
                <enhanced:img class="hidden md:block h-16 w-16 max-w-none" src="/static/images/favicons/favicon-128.png" alt=""/>
                <span class="hidden md:inline {navUnderlineClass}">Home</span>
            </a>

            <nav class="hidden md:flex flex-1 min-w-0 items-center gap-6 lg:gap-12" aria-label="Main">
                {#each desktopNavOptions as opt}
                    <div class="relative group">
                        <a
                                href={opt.link}
                                on:click={confirmPublishReset}
                                class="flex items-center text-surface-800 transition dark:text-surface-50"
                        >
                            <span class={navUnderlineClass}>
                                {opt.text}
                            </span>
                        </a>

                        {#if opt.dropDown?.length}
                            <div
                                    class="absolute left-0 top-full z-20 hidden pt-3 group-hover:block group-focus-within:block"
                            >
                                <div class="relative min-w-[220px] rounded-xl border border-surface-200 bg-surface-50 shadow-lg">
                                    <div
                                            class="absolute left-6 top-0 h-3 w-3 -translate-y-1/2 rotate-45 border-l border-t border-surface-200 bg-surface-50"
                                    ></div>

                                    <div class="p-2">
                                        {#each opt.dropDown as item}
                                            <a
                                                    href={item.link}
                                                    class="block whitespace-nowrap rounded-lg px-4 py-3 text-sm text-surface-700 transition hover:bg-surface-200 hover:text-surface-900"
                                            >
                                                {item.text}
                                            </a>
                                        {/each}
                                    </div>
                                </div>
                            </div>
                        {/if}
                    </div>
                {/each}
            </nav>

            <div class="hidden md:flex flex-none items-center gap-2 xl:gap-4">
                {#if loggedUser}
                    <a on:click={confirmPublishReset} href="/publish" class="{buttonClass} bg-primary-600">
                        Publish
                    </a>
                {:else}
                    <a href="/signin" class="{buttonClass} bg-primary-600">
                        Sign In
                    </a>
                {/if}
                <div class="border-l border-surface-300 h-8"/>
                <a href={requestFeatureUrl} class="{buttonClass} bg-secondary-500">
                    Request Feature
                </a>

                {#if loggedUser}
                    <div class="border-l border-surface-300 h-8"/>
                    <div data-testid="profile-picture" use:popup={popupHover} class="cursor-pointer w-8 [&>*]:pointer-events-none">
                        <img class="h-8 w-8 rounded-full object-cover" src={loggedUser.profilePicData
                            ? loggedUser.profilePicData
                            : defaultProfilePicturePath} alt={loggedUser.firstName}/>
                    </div>
                    <div data-popup="popupHover">
                        <!-- INNER DIV IS NEEDED TO AVOID STYLING CONFLICTS WITH THE data-popup  -->
                        <UserMenu supabase={supabase} loggedUser={loggedUser} device="desktop" />
                    </div>
                {/if}
            </div>

            <button type="button"
                    class="md:hidden ml-auto flex-none p-1 rounded-lg text-surface-700 dark:text-surface-50"
                    aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={menuOpen} aria-controls="mobile-menu"
                    on:click={toggleMenu} data-testid="mobile-menu-toggle">
                <Icon icon={menuOpen ? 'mdi:close' : 'solar:hamburger-menu-outline'} width="32" height="32"/>
            </button>
        </div>
    </div>

    {#if menuOpen}
        <!-- Below md. It sits inside the sticky header, so top-full is always right under the header, also when the
             page is scrolled. Height: the screen minus the header (100% is the header's height here); longer content
             scrolls inside the menu. -->
        <nav id="mobile-menu" data-testid="mobile-menu" aria-label="Menu"
             class="md:hidden absolute top-full inset-x-0 h-[calc(100dvh-100%)] overflow-y-auto overscroll-contain
                    flex flex-col gap-1 px-4 py-3 bg-surface-50 dark:bg-surface-900
                    border-t border-surface-300 dark:border-surface-700"
             transition:slide={{ duration: 300, easing: quartOut }}>
            {#each navOptions as opt}
                <a href={opt.link} class="{menuLinkClass} text-lg" on:click={confirmPublishReset}>
                    {opt.text}
                    {#if !opt.dropDown}
                        <Icon icon="oui:arrow-right" class="text-surface-500"/>
                    {/if}
                </a>
                {#if opt.dropDown}
                    <!-- touch screens have no hover, so the Browse types are listed right away -->
                    <div class="ml-4 pl-2 flex flex-col border-l border-surface-300 dark:border-surface-700">
                        {#each opt.dropDown as item}
                            <a href={item.link} class="{menuLinkClass} text-base" on:click={confirmPublishReset}>
                                {item.text}
                                <Icon icon="oui:arrow-right" class="text-surface-500"/>
                            </a>
                        {/each}
                    </div>
                {/if}
            {/each}

            <hr class="my-2 border-surface-300 dark:border-surface-700">

            {#if loggedUser}
                <UserMenu supabase={supabase} loggedUser={loggedUser} device="mobile" />
                <hr class="my-2 border-surface-300 dark:border-surface-700">
            {/if}

            <!-- the buttons share the row (flex-1); on phones Publish is hidden and Request Feature takes the full width -->
            <div class="flex gap-2">
                {#if loggedUser}
                    <!-- hidden on phones (below sm): publishing needs a larger screen -->
                    <a on:click={confirmPublishReset} href="/publish" class="hidden sm:flex {menuButtonClass} bg-primary-600">
                        Publish
                    </a>
                {:else}
                    <a href="/signin" class="{menuButtonClass} bg-primary-600">
                        Sign In
                    </a>
                {/if}
                <a href={requestFeatureUrl} class="{menuButtonClass} bg-secondary-500">
                    Request Feature
                </a>
            </div>
        </nav>
    {/if}
</header>

<style>
    .progress-bar-container {
        top: 0;
        left: 0;
        right: 0;
        width: 100%;
        height: 3px;
        background-color: transparent;
    }

    .progress-bar-meter {
        height: 100%;
        transition: width 0.2s cubic-bezier(0.25, 1, 0.5, 1);
    }

</style>

<script lang="ts">
    import { IconLink } from '$lib';
    import Icon from '@iconify/svelte';
    import { page } from '$app/stores';
    import type { SupabaseClient } from '@supabase/supabase-js';
    import type { User } from '@prisma/client';

    export let supabase: SupabaseClient;
    export let loggedUser: User & { profilePicData: string | null };

    export let device: 'mobile' | 'desktop';

    const confirmPublishReset = (event: MouseEvent) => {
        const url = $page.url.pathname;
        if(url.includes('publish/') || url.includes('edit')){
            const confirmation = confirm('Data will be lost. Are you sure you want to proceed?');
            if (!confirmation) {
                event.preventDefault();
                return;
            }

        }
    }
    const handleSignOut = () => {
        const url = $page.url.pathname;
        if(url.includes('publish/') || url.includes('edit')){
            const confirmation = confirm('Data will be lost. Are you sure you want to proceed?');
            if (confirmation) {
                supabase.auth.signOut()
            }
        } else {
            supabase.auth.signOut()
        }
    }

    const defaultProfilePicturePath = "/defaultProfilePic/profile.jpg"

    // The profile's other tabs and the settings; the profile card itself leads to Your Publications.
    // The tabs are chosen with ?tab= (see [user]/+page.svelte).
    $: profileLinks = loggedUser ? [
        { icon: 'ion:bookmark-sharp', href: `/${loggedUser.username}?tab=saved`, text: 'Saved Publications' },
        { icon: 'ion:document-text-sharp', href: `/${loggedUser.username}?tab=drafts`, text: 'Draft Publications' },
        { icon: 'ion:settings-sharp', href: `/${loggedUser.username}/settings`, text: 'Settings' },
    ] : [];

    // phone menu: the profile card and the tiles below it
    const tileClass = 'flex items-center gap-2 p-3 rounded-xl border border-surface-300 dark:border-surface-700 '
        + 'bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 '
        + 'text-base text-left text-surface-800 dark:text-surface-50';

</script>

{#if loggedUser}
    {#if device === 'mobile'}
        <!-- the profile card over the full width, then the links as tiles in two columns -->
        <div class="flex flex-col gap-2">
            <a href="/{loggedUser.username}" on:click={confirmPublishReset} class={tileClass}>
                <img class="h-14 w-14 flex-none rounded-full object-cover" src={loggedUser.profilePicData
                ? loggedUser.profilePicData
                : defaultProfilePicturePath} alt={loggedUser.firstName}/>
                <div class="flex flex-col min-w-0 ml-1">
                    <span class="text-lg font-semibold truncate">{loggedUser.firstName} {loggedUser.lastName}</span>
                    <span class="text-sm text-surface-600 dark:text-surface-300">Go to profile</span>
                </div>
                <Icon icon="oui:arrow-right" class="ml-auto flex-none text-surface-500"/>
            </a>
            <div class="grid grid-cols-2 gap-2">
                {#each profileLinks as link}
                    <a href={link.href} on:click={confirmPublishReset} class={tileClass}>
                        <Icon icon={link.icon} width="22" class="flex-none text-primary-600 dark:text-primary-400"/>
                        <span>{link.text}</span>
                    </a>
                {/each}
                <button type="button" on:click={handleSignOut} class={tileClass}>
                    <Icon icon="ion:log-out-outline" width="22" class="flex-none text-primary-600 dark:text-primary-400"/>
                    <span>Log out</span>
                </button>
            </div>
        </div>
    {:else}
        <div class="card relative z-60 bg-surface-50 border border-surface-300 p-4 w-64
                                dark:text-surface-50 dark:border-none">
            <div class="flex flex-col">
                <a href="/{loggedUser.username}" on:click={confirmPublishReset}
                   class="btn justify-start flex gap-2 items-center hover:bg-surface-200 rounded-lg p-1
                      dark:hover:bg-surface-700">
                    <img class="h-16 w-16 rounded-full object-cover" src={loggedUser.profilePicData
                        ? loggedUser.profilePicData
                        : defaultProfilePicturePath} alt={loggedUser.firstName}/>
                    <div class="flex flex-col">
                        <span>{loggedUser.firstName}</span>
                        <span class="text-sm">Go to profile</span>
                    </div>
                </a>
                <hr class="my-2">
                {#each profileLinks as link}
                    <IconLink icon={link.icon} href={link.href} link={link.text}/>
                {/each}
                <hr class="my-2">
            </div>
            <button on:click={handleSignOut} class="anchor">Log out</button>
        </div>
    {/if}
{/if}

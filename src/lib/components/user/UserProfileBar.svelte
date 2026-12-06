<script lang="ts">
    import { page } from '$app/state';
    import type { TUserWithPostsAndProfilePic } from '$lib/database/user';
	import ContactUser from './ContactUser.svelte';
	import { formatMemberSince } from '$lib/util/date';
	import { getModalStore, getToastStore, type ModalSettings } from '@skeletonlabs/skeleton';
	import { goto, invalidateAll } from '$app/navigation';
	type UserRoleValue = 'USER' | 'MODERATOR' | 'ADMIN';

    export let user:TUserWithPostsAndProfilePic;
    if (!user) {
        throw new Error("There was an error with exporting the user data. Please try again.");
    }
	const deletionTarget = user;

    export let userPhotoUrl: string | null;
    export let tabset: number;
    export let memberSince: Date | undefined = undefined;

    const numPosts = user.posts.filter((x) => !x.isDraft).length
    const numDrafts = user.posts.filter((x) => x.isDraft).length
	const availableRoles: UserRoleValue[] = ['USER', 'MODERATOR', 'ADMIN'];
	let selectedRole: UserRoleValue = user.role;
	let roleUpdatePending = false;

    /**
     * Check if the current user is the same as the user being viewed.
     */
    const currentlyAuth = () => page.data.session?.user.id === user.id;
	const canDeleteUser = () => {
		if (currentlyAuth()) return true;
		const viewer = page.data.loggedUser;
		if (viewer?.isAdmin === true || viewer?.role === 'ADMIN') return true;
		const targetIsPrivileged = deletionTarget.isAdmin === true ||
			deletionTarget.role === 'MODERATOR' ||
			deletionTarget.role === 'ADMIN';
		return viewer?.role === 'MODERATOR' && !targetIsPrivileged;
	};
	const modalStore = getModalStore();
	const toastStore = getToastStore();
	$: canManageRoles = page.data.loggedUser?.isAdmin === true || page.data.loggedUser?.role === 'ADMIN';

	async function updateRole() {
		roleUpdatePending = true;
		try {
			const response = await fetch(`/api/user/${deletionTarget.id}/role`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ role: selectedRole }),
			});
			if (!response.ok) {
				const body = await response.json().catch(() => ({}));
				throw new Error(body.error ?? `Failed to update role: ${response.status}`);
			}
			await invalidateAll();
		} catch (error) {
			toastStore.trigger({
				message: error instanceof Error ? error.message : 'Failed to update role',
				background: 'bg-error-200',
			});
			selectedRole = deletionTarget?.role ?? 'USER';
		} finally {
			roleUpdatePending = false;
		}
	}

	async function deleteUser() {
		const response = await fetch(`/api/user/${deletionTarget.id}`, { method: 'DELETE' });
		if (!response.ok) {
			throw new Error(`Failed to delete user: ${response.status}`);
		}

		if (currentlyAuth()) {
			await page.data.supabase.auth.signOut();
		}
		await goto('/browse?type=people');
	}

	function confirmUserDeletion() {
		const modal: ModalSettings = {
			type: 'confirm',
			title: currentlyAuth() ? 'Delete account' : 'Delete user',
			body: `Permanently delete ${deletionTarget.firstName} ${deletionTarget.lastName} and their publications?`,
			response: async (confirmed: boolean) => {
				if (confirmed) await deleteUser();
			},
		};
		modalStore.trigger(modal);
	}

    const defaultProfilePicturePath = "/defaultProfilePic/profile.jpg"
</script>

<!-- One card for every screen size: on top of the page below lg, a sidebar from lg.
     Its grid columns are set here; the page content next to it is set in [user]/+page.svelte. -->
<section class="col-span-full lg:col-span-4 xl:col-span-3 self-start mt-4
                flex flex-col items-center gap-4 p-6 rounded-lg border border-surface-300 bg-surface-50
                text-surface-800 dark:bg-surface-800 dark:text-surface-50 dark:border-surface-700"
         aria-label="Profile" data-testid="profile-card">
    <img src={userPhotoUrl ? userPhotoUrl : defaultProfilePicturePath} alt="{user.firstName} {user.lastName}"
         class="w-28 h-28 md:w-32 md:h-32 rounded-full object-cover flex-none" />

    <!-- min-w-0 + break-words: long names and words wrap instead of running out of the card -->
    <div class="w-full min-w-0 flex flex-col items-center gap-1 text-center">
        <h2 class="w-full text-xl font-semibold break-words">{user.firstName} {user.lastName}</h2>
        <p class="text-sm text-surface-500 dark:text-surface-400">
            {#if memberSince}Member since {formatMemberSince(memberSince)} · {/if}Reputation {user.reputation}
        </p>
        {#if user.email}
            <!-- an email has no spaces to wrap at, so it may break anywhere -->
            <p class="w-full text-sm break-all text-surface-700 dark:text-surface-200">{user.email}</p>
        {/if}
    </div>

    {#if user.aboutMe !== ''}
        <p class="w-full min-w-0 text-sm text-center break-words whitespace-pre-line text-surface-700 dark:text-surface-200">
            {user.aboutMe}
        </p>
    {/if}

    <!-- counts; on your own profile they switch to the matching tab -->
    <div class="flex flex-wrap justify-center gap-x-3 gap-y-1 text-sm text-surface-600 dark:text-surface-300">
        {#if currentlyAuth()}
            <button type="button" class="hover:underline" on:click={() => (tabset = 0)}>
                {numPosts} {numPosts === 1 ? 'publication' : 'publications'}
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" class="hover:underline" on:click={() => (tabset = 2)}>
                {numDrafts} {numDrafts === 1 ? 'draft' : 'drafts'}
            </button>
        {:else}
            <span>{numPosts} {numPosts === 1 ? 'publication' : 'publications'}</span>
        {/if}
    </div>

    <!-- main actions: side by side when there is room, stacked otherwise -->
    {#if currentlyAuth()}
        <div class="w-full flex flex-wrap gap-2">
            <a href="/{user.username}/edit" class="btn flex-1 whitespace-nowrap rounded-lg variant-filled-primary">Edit profile</a>
            <a href="/{user.username}/settings" class="btn flex-1 whitespace-nowrap rounded-lg variant-ghost-surface">Settings</a>
        </div>
    {:else}
        <ContactUser target_user={user} style="btn w-full rounded-lg variant-filled-primary" />
    {/if}

    <!-- moderation tools, kept apart from the normal actions. Deleting your own account is under Settings -->
    {#if canManageRoles || (canDeleteUser() && !currentlyAuth())}
        <div class="w-full flex flex-col gap-3 pt-4 border-t border-surface-300 dark:border-surface-600">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">Moderation</h3>
            {#if canManageRoles}
                <div class="flex flex-wrap items-end gap-2">
                    <label class="label flex-1 min-w-0" for="user-role">
                        <span class="text-sm">Role</span>
                        <select id="user-role" class="select" bind:value={selectedRole}>
                            {#each availableRoles as role}
                                <option value={role}>{role.toLowerCase()}</option>
                            {/each}
                        </select>
                    </label>
                    <button type="button" class="btn variant-filled-primary" disabled={roleUpdatePending || selectedRole === user.role} on:click={updateRole}>
                        {roleUpdatePending ? 'Saving…' : 'Save role'}
                    </button>
                </div>
            {/if}
            {#if canDeleteUser() && !currentlyAuth()}
                <button type="button" class="btn w-full rounded-lg variant-ghost-error" on:click={confirmUserDeletion}>
                    Delete user
                </button>
            {/if}
        </div>
    {/if}
</section>

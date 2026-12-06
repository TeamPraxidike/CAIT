<script lang="ts">
	import { Meta, PublicationCard, UserProfileBar } from '$lib';
	import type { LayoutData, PageServerData } from './$types';
    import { type Material, type Publication, PublicationType, type Tag, type User } from '@prisma/client';
	import type { FetchedFileItem } from '$lib/database';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { TabGroup, Tab } from '@skeletonlabs/skeleton';
    import type { ExtendedPublication } from '../api/publication/+server';

	/* This is the data that was returned from the server */
	export let data: LayoutData & PageServerData;

    type publication = (Publication & {
        materials: Material,
        tags: Tag[];
        coverPicData: string;
        publisher: User & {profilePicData: string};
    });
    // ?tab=saved and ?tab=drafts open that tab (the header menus link to them); anything else opens Your Publications.
    // Tab values: 0 = Your Publications, 1 = Saved Publications, 2 = Draft Publications (see the Tabs below).
    const tabFromUrl = (url: URL) => {
        const tab = url.searchParams.get('tab');
        return tab === 'saved' ? 1 : tab === 'drafts' ? 2 : 0;
    };

    let tabSet: number = tabFromUrl(page.url);
    // Read again after every navigation: going from one profile URL to another (another user, or your own profile
    // with another ?tab= from the menu) keeps this page component, so the line above doesn't run again.
    afterNavigate(({ to }) => {
        if (to) tabSet = tabFromUrl(to.url);
    });

    let user = data.user;
    let profilePic: FetchedFileItem = data.profilePic;
    let liked = data.liked;
    let saved: publication[] = data.saved;
    let posts = data.publications || [] as ExtendedPublication[];

    $: user = data.user;
    $: profilePic = data.profilePic;
    $: liked = data.liked;
    $: saved = data.saved;
    $: posts = data.publications || [] as ExtendedPublication[];



    function transformPosts(posts: ExtendedPublication[]): publication[] {
        return posts
            .map((publication) => publication as publication)
    }


    let cardPosts: publication[] = [];
    let cardDrafts: publication[] = [];

    $: cardPosts = transformPosts(posts).filter(x => !x.isDraft);
    $: cardDrafts = transformPosts(posts).filter(x => x.isDraft);


    const getEncapsulatingType = (publication: any): string => {
        if(publication.type === PublicationType.Material) return publication.materials.encapsulatingType;
        else return PublicationType.Circuit;
    }
</script>

<Meta title="Profile" description="CAIT" type="site" />

<UserProfileBar user={user} userPhotoUrl={profilePic.data} bind:tabset={tabSet} memberSince={data.memberSince}/>



<!-- below lg full width under the profile card; from lg next to it (the card takes 4 of 12, xl: 3 of 12) -->
<div class="col-span-full lg:col-span-8 xl:col-span-9 min-w-0">
    {#if page.data.session?.user.id === user.id}
        <TabGroup justify="justify-center" class="col-span-8 lg:col-span-full">
            <Tab bind:group={tabSet} name="tab1" value={1}>
                <span class="md:hidden">Saved</span>
                <span class="hidden md:inline">Saved Publications</span>
            </Tab>
            <Tab bind:group={tabSet} name="tab2" value={0}>
                <span class="md:hidden">Your</span>
                <span class="hidden md:inline">Your Publications</span>
            </Tab>
            <Tab bind:group={tabSet} name="tab3" value={2}>
                <span class="md:hidden">Draft</span>
                <span class="hidden md:inline">Draft Publications</span>
            </Tab>
            <svelte:fragment slot="panel">
                {#if tabSet === 0}
                    {#if posts.length === 0}
                        <p class="col-span-2 text-center">So empty... There are no publications here </p>
                    {:else}
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {#each cardPosts as publication, i}
                                <div class="col-span-1">
                                    <PublicationCard imgSrc={publication.coverPicData}
                                                     publication={publication}
                                                     liked={liked.includes(publication.id)}
                                                     saved={data.savedByUser.includes(publication.id)}
                                                     publisher={publication.publisher}
                                                     materialType={getEncapsulatingType(publication)}/>
                                </div>
                            {/each}
                        </div>
                    {/if}
                {:else if tabSet === 1}
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {#if saved.length !== 0}
                            {#each saved as publication}
                                <div class="col-span-1">
                                    <PublicationCard imgSrc={publication.coverPicData}
                                                     {publication} liked={liked.includes(publication.id)}
                                                     publisher={publication.publisher}
                                                     materialType={getEncapsulatingType(publication)}/>
                                </div>
                            {/each}
                        {/if}
                    </div>
                {:else if tabSet === 2}
                    {#if posts.length === 0}
                        <p class="col-span-2 text-center">You don't have any draft publications</p>
                    {:else}
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {#each cardDrafts as publication, i}
                                <div class="col-span-1">
                                    <PublicationCard imgSrc={publication.coverPicData}
                                                     publication={publication}
                                                     liked={liked.includes(publication.id)}
                                                     saved={data.savedByUser.includes(publication.id)}
                                                     publisher={publication.publisher}
                                                     materialType={getEncapsulatingType(publication)}/>
                                </div>
                            {/each}
                        </div>
                    {/if}
                {/if}
            </svelte:fragment>
        </TabGroup>
    {:else}
            <h3 class="text-xl mt-8 text-surface-900 col-span-full text-center dark:text-surface-50">
                {user.firstName}'s Publications
            </h3>
            {#if posts.length === 0}
                <p class="col-span-full text-center">So empty... There are no publications here</p>
            {:else}
				<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
					{#each cardPosts as publication}
						<div class="col-span-1">
							<PublicationCard imgSrc={publication.coverPicData}
											 publication={publication}
											 liked={liked.includes(publication.id)}
											 saved={data.savedByUser.includes(publication.id)}
											 publisher={publication.publisher}/>
						</div>
					{/each}
                </div>
            {/if}
    {/if}
</div>

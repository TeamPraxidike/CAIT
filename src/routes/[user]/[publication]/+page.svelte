<script lang="ts">
    import type {LayoutServerData, PageServerData} from './$types';
	import {
		AddInteractionForm,
		CircuitComponent,
		Comment,
		FileTable,
		getDateDifference, HorizontalScroll,
		Meta, Tag,
		UserProp,
		ShareButton
	} from '$lib';
    import {fly, scale} from 'svelte/transition';
    import {TabGroup, Tab} from '@skeletonlabs/skeleton';

    import {onMount} from 'svelte';
    import JSZip from 'jszip';
    import Icon from '@iconify/svelte';
    import type {PublicationView, UserPfp} from './+layout.server';
    import {
        getModalStore,
        getToastStore,
        type ModalSettings,
        type ToastSettings,
        Avatar,
        Accordion,
        AccordionItem
    } from '@skeletonlabs/skeleton';
    import {goto} from '$app/navigation';
	import {downloadFileFromSupabase, IconMapExtension, saveFile} from '$lib/util/file';
    import {
        type Comment as PrismaComment,
        type Difficulty,
        PublicationType,
        type Reply,
        type User
    } from '@prisma/client';
    import {page} from '$app/state';
    import { SvelteFlowProvider } from '@xyflow/svelte';
    import type { NodeInfo } from '$lib/components/circuits/methods/CircuitTypes';
	import type {FetchedFileArray, FetchedFileItem} from '$lib/database';
	import ContributorsPreview from '$lib/components/publication/preview/ContributorsPreview.svelte';
	import type { Contributor } from '$lib/components/publication/preview/ContributorsModal.svelte';
	import MaterialDetails from '$lib/components/publication/preview/MaterialDetails.svelte';
	import DraftShareButton from '$lib/components/publication/DraftShareButton.svelte';
	import MaintainersPreview from '$lib/components/publication/preview/MaintainersPreview.svelte';

	const toastStore = getToastStore();
	const modalStore = getModalStore();

	export let data: LayoutServerData & PageServerData;
	//$: ({ loggedUser } = data);
	let loggedUser = page.data.loggedUser;
	const userId = page.data.session?.user.id;

	let imgSrc: string|null = null;

	const defaultCoverPicturePath = "/defaultCoverPic/assignment.jpg"

	let supabaseClient = page.data.supabase;
	let tabSet: number = 0;
	let pubView: PublicationView;
	let isMaterial: boolean;
	let likedComments: number[] = [];
	let likedReplies: number[] = [];
	let liked: boolean = false;
	let likes: number;
	let likedPublications: number[] = [];
	let savedPublications: number[] = [];
	let reported: boolean = false;
	let saved: boolean = false;
	let tags: string[] = [];
	let created: string;
	let comments: (PrismaComment & {
		replies: (Reply & { user: User & { profilePicData: string } })[];
		user: User & { profilePicData: string }
	})[] = [];
	let userSpecificInfo: { liked: boolean; saved: boolean };
	let diff: Difficulty = data.pubView.publication.difficulty;

    pubView = data.pubView as PublicationView;
    isMaterial = pubView.isMaterial;
    const nodes : NodeInfo[] = isMaterial ? [] : pubView.publication.circuit.nodes.map(node => ({
        id: node.publication.id,
        title: node.publication.title,
		username: node.publication.publisher.username,
        isMaterial: node.publication.type === PublicationType.Material,
        next: node.next,
        posX: node.posX,
        posY: node.posY,
        extensions: node.extensions,
        publisherId: node.publication.publisherId
    }));
	const fileUrls: string[] = isMaterial ? data.pubView.publication.materials.fileURLs.map((x) => x.url) : [];
    userSpecificInfo = data.userSpecificInfo as { liked: boolean; saved: boolean }
    likedComments = data.likedComments as number[];
    likedReplies = data.likedReplies as number[];

	liked = userSpecificInfo.liked;
	likes = pubView.publication.likes;

	likedPublications = data.liked as number[];
	savedPublications = data.saved.saved as number[];
	reported = data.reported;

	saved = userSpecificInfo.saved;
	$: comments = pubView.publication.comments;
	tags = pubView.publication.tags.map(tag => tag.content) as string[];
	created = getDateDifference(pubView.publication.createdAt, new Date()) as string;

	$: if (data) {
		pubView = data.pubView as PublicationView;

		userSpecificInfo = data.userSpecificInfo as { liked: boolean; saved: boolean };
		likedComments = data.likedComments as number[];
		likedReplies = data.likedReplies as number[];
		diff = data.pubView.publication.difficulty;

		isMaterial = data.pubView.isMaterial;

		//files = isMaterial ? createFileList(data.pubView.fileData, data.pubView.publication.materials.files) : [];
		//fetchFiles()

		liked = data.userSpecificInfo.liked;
		likes = data.pubView.publication.likes;

		// circuitsPubAppearIn = data.circuitsPubAppearIn;
		// similarPublications = data.similarPublications;

		likedPublications = data.liked as number[];
		savedPublications = data.saved.saved as number[];
		reported = data.reported;

		saved = data.userSpecificInfo.saved;
		comments = data.pubView.publication.comments;
		tags = pubView.publication.tags.map(tag => tag.content) as string[];
		created = getDateDifference(data.pubView.publication.updatedAt, new Date()) as string;
		imgSrc = pubView.coverFileData?.data;
	}

	$:likedColor = liked ? 'text-secondary-500' : 'text-surface-500';
	$:savedColor = saved ? 'text-secondary-500' : 'text-surface-500';

	const successfulReport: ToastSettings = {
		message: 'Publication successfully reported',
		background: 'variant-filled-success'
	};
	const successfulUnreport: ToastSettings = {
		message: 'Publication successfully unreported',
		background: 'variant-filled-success'
	};


	const sendReportRequest = async () => {
		await fetch(`/api/user/${userId}/report/${pubView.publication.id}`, {
			method: 'POST'
		}).then(() => reported = !reported);
		if (reported) {
			toastStore.trigger(successfulReport);
		} else {
			toastStore.trigger(successfulUnreport);
		}
	};
	const toggleReport = async () => {
		if (!reported)
			modalStore.trigger(modal);
		else
			await sendReportRequest();
	};

	const toggleLike = async () => {
		likes = liked ? likes - 1 : likes + 1;
		await fetch(`/api/user/${userId}/liked/${pubView.publication.id}`, {
			method: 'POST'
		}).then(() => liked = !liked);
	};
	const toggleSave = async () => {
		await fetch(`/api/user/${userId}/saved/${pubView.publication.id}`, {
			method: 'POST'
		}).then(() => saved = !saved);
	};

	onMount(() => {
		created = getDateDifference(pubView.publication.createdAt, new Date());
	});

	async function deletePublication() {
		let url: string;
		if (isMaterial) {
			url = '/api/material/' + pubView.publication.id;
		} else {
			url = '/api/circuit/' + pubView.publication.id;
		}
		try {
			const response = await fetch(url, {
				method: 'DELETE'
			})
			
			if (response.status === 401){
				toastStore.trigger({
					message: 'You are not authorized to delete this publication',
					background: 'bg-error-200',
					classes: 'text-surface-900'
				});
				return;
			}

			if (!response.ok){
				toastStore.trigger({
					message: 'Failed to delete publication',
					background: 'bg-error-200',
					classes: 'text-surface-900'
				});
				return;
			}
			
			toastStore.trigger({
				message: 'Publication deleted successfully',
				background: 'bg-success-200',
				classes: 'text-surface-900'
			});
			if (isMaterial) {
				goto('/browse');
			} else {
				goto('/browse?type=circuits');
			}
		} catch (e) {
			console.error(e);
		}
	}

	function promptForDeletion() {
		modalStore.trigger({
			type: 'confirm',
			title: 'Delete Publication',
			body: 'Are you sure you want to delete this publication?',
			response: (r: boolean) => {
				if (r) deletePublication();
			}
		});
	}

	async function downloadFiles() {
		const zip = new JSZip();

		const files: FetchedFileArray = await data.fetchedFiles;
		for (let i = 0; i < files.length; i++) {
			const file: FetchedFileItem = files[i];
			const downloaded = await downloadFileFromSupabase(supabaseClient, file);
			if (downloaded) zip.file(downloaded.name, await downloaded.arrayBuffer());
		}

		const zipBlob = await zip.generateAsync({ type: 'blob' });
		saveFile(zipBlob, pubView.publication.title + '.zip');
	}

	const extractNodesFromPubView  = () : NodeInfo[] => {
		return pubView.publication.circuit.nodes.map(x => ({
			id: x.publicationId,
			title: x.publication.title,
			isMaterial: x.publication.type === PublicationType.Material,
			extensions: x.extensions,
			username: x.publication.publisher.username,
			posX:x.posX,
			posY:x.posY,
			next:x.next
		}))
	}

	/**
	 * add placeholder comment to make it smoother
	 */
	const addComment = async (event: CustomEvent) => {
		const content = event.detail.content;
		const comment = {
			id: content.id,
			userId: content.userId,
			publicationId: content.publicationId,
			likes: 0,
			content: content.content,
			createdAt: content.createdAt,
			updatedAt: content.updatedAt,
			replies: content.replies,
			user: loggedUser
		};
		comments = [...comments, comment];
	};


	const addReply = (event: CustomEvent) => {
		let commentIndex = comments.findIndex(c => c.id === event.detail.content.commentId);
		const replies = [
			...comments[commentIndex].replies,
			{	
				likes: 0,
				user: loggedUser,
				...event.detail.content
			}
		]
		if (commentIndex !== -1) {
			comments[commentIndex] = {
				...comments[commentIndex],
				replies: replies
			};
			comments = [...comments];
		}
	};

	/*
	method to update likes and dislikes prior to reloading the page to deal with updating issues from the backend
	 */
	const updateLikes = (event: CustomEvent) => {
		const liked = event.detail.like;
		const reply = event.detail.reply;
		const id = event.detail.id;

		if (reply) {
			if (liked) {
				likedReplies.push(id);
			} else {
				likedReplies = likedReplies.filter(x => x !== id);
			}
		} else {
			if (liked) {
				likedComments.push(id);
			} else {
				likedComments = likedComments.filter(x => x !== id);
			}
		}
	};

	const getFileExtension = (filePath: string): string => {
		const index = filePath.lastIndexOf('.');
		return index !== -1 ? filePath.substring(index + 1) : '';
	};
	const tagFilter = (event: CustomEvent) => {
		const tagContent = event.detail.text;
		if (isMaterial) {
			goto(`/browse?type=materials&tags=${tagContent}`);
		} else {
			goto(`/browse?type=circuits&tags=${tagContent}`);

		}
	};
	const modal: ModalSettings = {
		type: 'confirm',
		title: 'Are you sure you want to report this publication?',
		body: 'You can unreport it later if you decide to.',
		response: async (r: boolean) => {
			if (r) {
				await sendReportRequest();
			}
		}
	};

	// Assures currently displayed tab is 0 (materials/circuit)
	function handleTabEvent(event: any) {
		const { tabValue } = event.detail;
		tabSet = tabValue;
	}

	let hoverDivReport: HTMLDivElement;
	let isHoveredReport = false;
	let hoverEdit: HTMLButtonElement;
	let isHoveredEdit = false;
	let hoverDelete: HTMLButtonElement;
	let isHoveredDelete = false;
	const handleHoverReport = () => isHoveredReport = !isHoveredReport;
	const handleHoverDelete = () => isHoveredDelete = !isHoveredDelete;
	const handleHoverEdit = () => isHoveredEdit = !isHoveredEdit;

	$: deleteIcon = isHoveredDelete ? 'mdi:trash-can' : 'mdi:trash-can-outline';
	$: editIcon = isHoveredEdit ? 'mdi:pencil' : 'mdi:pencil-outline';

	// Phones get the publication actions behind a menu button, since the icons are too small to tap reliably
	let actionsMenu: HTMLDivElement;
	let actionsMenuOpen = false;

	function closeActionsMenuOnOutsideClick(event: MouseEvent) {
		if (actionsMenuOpen && actionsMenu && !actionsMenu.contains(event.target as Node)) {
			actionsMenuOpen = false;
		}
	}

	function closeActionsMenuOnEscape(event: KeyboardEvent) {
		if (event.key === 'Escape') actionsMenuOpen = false;
	}

	const focusOnOpen = (node: HTMLElement) => node.focus();

	// Up to this many maintainers are shown as cards; with more, a preview box opens a popup with all of them
	const MAINTAINER_CARDS_LIMIT = 2;
	// the layout load adds profilePicData to every maintainer, but the Prisma part of the type hides it from filter()
	$: otherMaintainers = (pubView.publication.maintainers as UserPfp[]).filter(
		(maintainer) => maintainer.id !== pubView.publication.publisher.id,
	);
	$: canManagePublication =
		pubView.publication.publisherId === page.data.session?.user.id ||
		(Array.isArray(pubView.publication.maintainers) &&
			pubView.publication.maintainers.some(
				(maintainer) => maintainer.id === page.data.session?.user.id,
			)) ||
		loggedUser?.isAdmin === true ||
		loggedUser?.role === 'MODERATOR' ||
		loggedUser?.role === 'ADMIN';

	onMount(() => {
		if (hoverDivReport && hoverEdit && hoverDelete) {
			hoverDivReport.addEventListener('mouseenter', handleHoverReport);
			hoverDivReport.addEventListener('mouseleave', handleHoverReport);

			hoverEdit.addEventListener('mouseenter', handleHoverEdit);
			hoverEdit.addEventListener('mouseleave', handleHoverEdit);
			hoverDelete.addEventListener('mouseenter', handleHoverDelete);
			hoverDelete.addEventListener('mouseleave', handleHoverDelete);

			return () => {
				hoverDivReport.removeEventListener('mouseenter', handleHoverReport);
				hoverDivReport.removeEventListener('mouseleave', handleHoverReport);

				hoverEdit.removeEventListener('mouseenter', handleHoverEdit);
				hoverDelete.removeEventListener('mouseenter', handleHoverDelete);
				hoverEdit.removeEventListener('mouseleave', handleHoverEdit);
				hoverDelete.removeEventListener('mouseleave', handleHoverDelete);
			};
		}
	});

	// One entry per publisher of the circuit's nodes. A Map keyed by user id drops the
	// duplicates when someone made several of the nodes, and keeps the order of first appearance.
	$: circuitContributors = isMaterial
		? []
		: Array.from(
			new Map(
				pubView.publication.circuit.nodes.map((node): [string, Contributor] => {
					const publisher = node.publication.publisher;
					return [publisher.id, {
						id: publisher.id,
						username: publisher.username,
						name: `${publisher.firstName} ${publisher.lastName}`,
						profilePicData: publisher.profilePicData,
					}];
				})
			).values()
		);
</script>

<Meta title={pubView.publication.title} description="CAIT" type="site" />

<svelte:window on:click={closeActionsMenuOnOutsideClick} on:keydown={closeActionsMenuOnEscape} />

<div class="flex flex-col col-span-full overflow-x-hidden mt-20">
	<!-- Cover above the title on phones (below sm), to the right of it from sm, in the right column from lg up -->
	<div class="flex flex-col sm:flex-row sm:items-start sm:gap-6">
		<img src={imgSrc ? imgSrc : defaultCoverPicturePath } alt="Cover" class="w-full sm:w-2/5 sm:flex-none sm:order-last aspect-video object-cover border rounded select-none lg:hidden mb-4 sm:mb-0" draggable="false" />
		<div class="flex flex-col flex-1 min-w-0">
			<div class="flex flex-row justify-start items-start">

				<h2 class="min-w-0 text-lg sm:text-2xl xl:text-4xl font-semibold break-words pr-2">{pubView.publication.title}</h2>
				{#if data.pubView.publication.isDraft}
					<div class="flex-none bg-warning-100 text-warning-700 rounded-full px-3 py-1 inline-block mr-6">
						<p class="text-sm font-semibold">Draft</p>
					</div>
				{/if}

				{#if canManagePublication}
					<!-- Phones (below sm): actions behind a menu button. Editing is not offered on phones. -->
					<div class="relative flex-none ml-auto sm:hidden" bind:this={actionsMenu}>
						<button type="button"
								class="btn-icon w-11 h-11 hover:bg-surface-200 dark:hover:bg-surface-700"
								aria-label="Publication actions"
								aria-haspopup="menu"
								aria-expanded={actionsMenuOpen}
								data-testid="publication-actions-menu"
								on:click={() => actionsMenuOpen = !actionsMenuOpen}>
							<Icon icon="mdi:dots-vertical" width="24" class="text-surface-700 dark:text-surface-200" />
						</button>

						{#if actionsMenuOpen}
							<div role="menu"
								 class="absolute right-0 top-full mt-1 z-10 w-56 p-1 rounded-lg shadow-xl bg-surface-50 dark:bg-surface-800 border border-surface-200 dark:border-surface-600 origin-top-right"
								 transition:scale={{ duration: 150, start: 0.9 }}>
								<button type="button" role="menuitem"
										use:focusOnOpen
										data-testid="delete-publication-mobile"
										class="w-full flex items-center gap-3 px-3 py-3 rounded-md text-error-500 hover:bg-error-500/10 focus:bg-error-500/10 focus:outline-none"
										on:click={() => { actionsMenuOpen = false; promptForDeletion(); }}>
									<Icon icon="mdi:trash-can-outline" width="20" />
									Delete publication
								</button>
								<p class="px-3 pt-1 pb-2 text-xs text-surface-500">Editing is available on larger screens.</p>
							</div>
						{/if}
					</div>

					<!-- sm and up: edit and delete buttons, with bigger tap areas below lg -->
					<div class="hidden sm:flex flex-none items-center gap-2 lg:gap-1">
						<button bind:this={hoverEdit}
								data-testid="edit-publication"
								on:click={() => goto(`/${pubView.publication.publisher.username}/${pubView.publication.id}/edit/${isMaterial ? 'material' : 'circuit'}`)}
								type="button" class="btn self-center m-0 p-2 lg:p-0">
							<Icon icon={editIcon} width="24" class="w-7 h-7 lg:w-6 lg:h-6 text-surface-700" />
						</button>
						<button on:click={promptForDeletion} type="button" class="btn m-0 p-2 lg:p-0"
								data-testid="delete-publication"
								bind:this={hoverDelete}>
							<Icon icon={deleteIcon} width="24" class="w-7 h-7 lg:w-6 lg:h-6 text-error-400" />
						</button>
					</div>
				{/if}
			</div>

			<div class="flex flex-wrap gap-4 items-center">
				<div class="flex gap-2">
					<p class="text-sm text-surface-500">{created}</p>

					{#if isMaterial}
						{#if pubView.publication.materials.files.length === 1}
							<Icon
								icon={IconMapExtension.get(pubView.publication.materials.files.map((f => getFileExtension(f.title)))[0]) || 'vscode-icons:file-type-text'}
								class="text-xl text-surface-500" />
						{:else}
							<Icon icon="clarity:file-group-solid" class="text-xl text-primary-500" />
						{/if}
					{:else }
						<Icon icon="mdi:graph" class="text-xl text-primary-500" />
					{/if}
				</div>

				<div class="flex flex-wrap gap-2 my-2">
					{#each tags as tag}
						<Tag tagText={tag} removable={false} onView={true} on:FilterTag={tagFilter} />
					{/each}
				</div>
			</div>
		</div>
	</div>

	<!-- Mobile and tablet: course and publisher/maintainers below the title (shown in the right column from lg up) -->
	<div class="lg:hidden flex flex-col gap-3 my-4">
		{#if pubView.publication.course !== null}
			<div class="text-surface-700 text-sm">
				<span>Part of the</span>
				<a href={`/courses/${pubView.publication.course.courseName}`} class="font-semibold text-primary-600 hover:underline">{pubView.publication.course.courseName}</a>
				<span>course</span>
			</div>
		{/if}

		<div class="grid grid-cols-2 gap-2">
			<UserProp role="Publisher"
					  userPhotoUrl={pubView.publication.publisher.profilePicData}
					  view="material"
					  bind:user={pubView.publication.publisher}
					  subject={pubView.publication}/>

			{#if otherMaintainers.length <= MAINTAINER_CARDS_LIMIT}
				{#each otherMaintainers as maintainer (maintainer.id)}
					<UserProp role="Maintainer" userPhotoUrl={maintainer.profilePicData}
							  view="material" user={maintainer} subject={pubView.publication} />
				{/each}
			{:else}
				<MaintainersPreview maintainers={otherMaintainers} subject={pubView.publication} testId="maintainers-preview-compact" />
			{/if}
		</div>

		{#if circuitContributors.length > 0}
			<ContributorsPreview contributors={circuitContributors} testId="contributors-preview-compact" />
		{/if}
	</div>
</div>
<div class="col-span-full grid grid-cols-1 gap-8 lg:grid-cols-4 lg:gap-12 items-start w-full">

	<!--  LEFT BIG COLUMN  -->
	<div class="flex flex-col gap-2 lg:col-span-3">
		<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
			<section aria-labelledby="learning-objectives-heading">
				<h2 id="learning-objectives-heading" class="text-lg font-semibold text-surface-900 dark:text-surface-50">
					Learning objectives
				</h2>
				{#if pubView.publication.learningObjectives.length === 0}
					<p class="mt-1 text-surface-700 dark:text-surface-300">No learning objectives have been indicated.</p>
				{:else}
					<ul class="mt-2 list-disc space-y-1 pl-5 text-surface-700 dark:text-surface-300">
							{#each pubView.publication.learningObjectives as lo}
								<li>{lo}</li>
							{/each}
					</ul>
				{/if}
			</section>

			<section aria-labelledby="prior-knowledge-heading">
				<h2 id="prior-knowledge-heading" class="text-lg font-semibold text-surface-900 dark:text-surface-50">
					Prior knowledge
				</h2>
				{#if pubView.publication.prerequisites.length === 0}
					<p class="mt-1 text-surface-700 dark:text-surface-300">No prior knowledge has been indicated.</p>
				{:else}
					<ul class="mt-2 list-disc space-y-1 pl-5 text-surface-700 dark:text-surface-300">
						{#each pubView.publication.prerequisites as pk}
							<li>{pk}</li>
						{/each}
					</ul>
				{/if}
			</section>
		</div>
		<section aria-labelledby="description-heading">
			<h2 id="description-heading" class="text-lg font-semibold text-surface-900 dark:text-surface-50">Description</h2>
			<p class="mt-1 text-surface-700 dark:text-surface-400 w-full max-w-full break-words whitespace-pre-wrap">{pubView.publication.description}</p>
		</section>
		{#if isMaterial}
			<MaterialDetails
				timeEstimate={pubView.publication.materials.timeEstimate}
				copyright={pubView.publication.materials.copyright}
				selfMade={pubView.publication.materials.selfMade} />
		{/if}

		<div class="w-full flex justify-end">
			<div class="col-span-full flex flex-col items-start mt-2">
				<div class="flex items-center text-3xl rounded-lg border mt-4">
					<button type="button"
							data-testid="like-button"
							class="text-xs flex gap-x-1 items-center px-2 btn rounded-l-lg"
							on:click={() => toggleLike()}>
						<Icon class="text-2xl {likedColor}" icon="material-symbols:star" />
						<span>{likes}</span>
					</button>
					{#if isMaterial}
						<button type="button" data-testid="download-publication" class="flex items-center text-xl btn text-surface-500 px-2 rounded-r-lg"
								on:click={downloadFiles}>
							<Icon class="xl:text-2xl" icon="material-symbols:download" />
						</button>
					{/if}
					<button type="button" data-testid="save-button"
							class="flex items-center text-xl btn text-surface-500 px-2 rounded-r-lg"
							on:click={() => toggleSave()}>
						<Icon class="xl:text-2xl {savedColor}" icon="ic:baseline-bookmark" />
					</button>

					{#if !pubView.publication.isDraft}
						<ShareButton
							path={`/${pubView.publication.publisher.username}/${pubView.publication.id}`}
							title={pubView.publication.title}
							description={pubView.publication.description}
							learningObjectives={pubView.publication.learningObjectives}
							style="flex items-center text-xl btn text-surface-500 px-2"
						/>
					{:else if pubView.publication.publisherId === page.data.session?.user.id}
						<DraftShareButton
							publicationId={pubView.publication.id}
							path={`/${pubView.publication.publisher.username}/${pubView.publication.id}`}
							style="flex items-center text-xl btn text-surface-500 px-2"
						/>
					{/if}

					<div bind:this={hoverDivReport}>
						<button on:click={toggleReport} data-testid="report-button" class="pl-2 pr-1">
							{#if reported}
								<Icon icon="material-symbols:flag" class="self-center size-6 text-surface-600" />
							{:else}
								<Icon icon="material-symbols:flag-outline"
									  class="self-center size-6 text-surface-600" />
							{/if}
						</button>
						{#if isHoveredReport}
							<div
								class="absolute mt-2 bg-surface-50 bg-opacity-100 shadow-md p-2 rounded-lg flex gap-2 items-center transition-all duration-300"
								style="z-index: 9999;" transition:fly={{ y: -8, duration: 400 }}>
								<p class="text-xs">Report publication</p>
							</div>
						{/if}
					</div>
				</div>
			</div>
		</div>
		<TabGroup>
			<Tab bind:group={tabSet} name="Materials" value={0}>
				Materials
			</Tab>
			<Tab bind:group={tabSet} name="Discussion" value={1}>
				Discussion
			</Tab>
			<Tab bind:group={tabSet} name="Related" value={2}>
				Related
			</Tab>
			<Tab bind:group={tabSet} name="Activity Log" value={3}>
				Activity Log
			</Tab>

			<svelte:fragment slot="panel">
				{#if tabSet === 0}

					<!--    FILES -->
					<!--Uses the "Streaming" feature in SvelteKit-->
					{#if isMaterial}
						{#await data.fetchedFiles}
							<p>Loading files...</p>
						{:then files}
							{#if files.length === 0 && fileUrls.length === 0}
								<p>This publication has no files</p>
							{:else}
								<div class="w-full">
<!--									<FileTable operation="download"-->
<!--											   files={createFileList(files, pubView.publication.materials.files)}-->
<!--											   fileURLs={fileUrls}/>-->
									<FileTable operation="download"
											   fileFormat="fetch"
											   supabaseClient={supabaseClient}
											   files={files}
											   fileURLs={fileUrls}/>
								</div>
							{/if}
						{:catch error}
							<!--TODO: Change color-->
							<p style="color: red">Error while loading files. Reload the page to try again</p>
						{/await}
					{:else}
						<div class="w-full">
							<SvelteFlowProvider>
								<CircuitComponent publishing="{false}" dbNodes="{extractNodesFromPubView()}"/>
							</SvelteFlowProvider>						</div>
					{/if}

				{:else if tabSet === 1}

					<!--    DISCUSSION -->
					{#if page.data.session?.user}
						<AddInteractionForm publisher={loggedUser} on:addedReply={addComment} addComment='{true}'
											commentId="{1}" publicationId="{pubView.publication.id}" />
					{/if}

					{#each comments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) as comment (comment.id)}
						<Comment commenter={loggedUser} on:likeUpdate={updateLikes} on:ReplyAction={addReply}
								 interaction={comment}
								 photoUrl={comment.user.profilePicData}
								 isReply={false} userName="{comment.user.firstName} {comment.user.lastName}"
								 liked='{likedComments.includes(comment.id)}'
						/>
						{#each comment.replies.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) as reply (reply.id)}
							<Comment commenter={loggedUser} on:likeUpdate={updateLikes} interaction={reply}
									 isReply={true}
									 photoUrl={reply.user.profilePicData}
									 userName="{reply.user.firstName} {reply.user.lastName}"
									 liked='{likedReplies.includes(reply.id)}' />
						{/each}
					{/each}


				{:else if tabSet === 2}

					<!--SHOW SIMILAR PUBLICATIONS-->
					<!--Uses the "Streaming" feature in SvelteKit-->
					{#await data.similarPublications}
						<p>Loading similar publications...</p>
					{:then similar}
						{#if similar.length > 0}
							<div class="col-span-full flex flex-col mb-1 gap-1 mt-10">
								<h2 class="text-2xl">Other publications similar to this:</h2>
								<hr>
							</div>
							<div class="col-span-full">
								<HorizontalScroll publications="{similar}" bind:liked="{likedPublications}"
												  bind:saved="{savedPublications}"
												  on:resetTab={handleTabEvent} />
							</div>
						{/if}
					{:catch error}
						<!--TODO: Change color-->
						<p style="color: red">Error while loading similar publications. Reload the page to try again</p>
					{/await}

					<!--    CIRCUITS THAT INCLUDE THIS CONTENT -->
					<!--Uses the "Streaming" feature in SvelteKit-->
					{#await data.circuitsPubAppearIn}
						<p>Loading circuits that feature this publication...</p>
					{:then cPAI}
						{#if cPAI.length > 0}
							<div class="col-span-full flex flex-col mb-1 gap-1 mt-10">
								<h2 class="text-2xl">This publication appears in:</h2>
								<hr>
							</div>
							<div class="col-span-full">
								<HorizontalScroll publications="{cPAI}" bind:liked="{likedPublications}"
												  bind:saved="{savedPublications}"
												  on:resetTab={handleTabEvent} />
							</div>
						{/if}
					{:catch error}
						<!--TODO: Change color-->
						<p style="color: red">Error while loading circuits. Reload the page to try again</p>
					{/await}
				{:else if tabSet === 3}
					{#await data.history}
						<p>Loading history...</p>
					{:then history}
						<div class="flex flex-col gap-4 mt-4">
							{#if history.length === 0}
								<p class="text-surface-500">No activity recorded yet.</p>
							{:else}
								{#each history as event}
									<div class="card p-4 variant-filled-surface">
										<header class="flex justify-between items-center mb-2">
											<div class="flex items-center gap-2">
												{#if event.user}
													{#if event.user.profilePicData}
														<Avatar src={event.user.profilePicData} width="w-8" />
													{:else}
														<Avatar initials="{event.user.firstName[0]}{event.user.lastName[0]}" width="w-8" />
													{/if}
													<span class="font-bold">{event.user.firstName} {event.user.lastName}</span>
												{:else}
												    <Avatar initials="?" width="w-8" />
													<span class="font-bold italic">Unknown User</span>
												{/if}
												<span class="badge variant-soft-primary">{event.action}</span>
											</div>
											<div class="text-sm opacity-70">
												{new Date(event.createdAt).toLocaleDateString('en-GB')} {new Date(event.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
											</div>
										</header>
										<section>
											{#if event.comment}
												<p class="mb-2 break-all whitespace-pre-wrap">{event.comment}</p>
											{/if}
											{#if event.meta && event.meta.fileChanges && event.meta.fileChanges.length > 0}
												<Accordion>
													<AccordionItem>
														<svelte:fragment slot="summary">Files changed ({event.meta.fileChanges.length})</svelte:fragment>
														<svelte:fragment slot="content">
															<div class="flex flex-col gap-2">
																{#each event.meta.fileChanges as fileChange}
																	<div class="text-sm w-full pl-6 -indent-6">
																		<span class="inline-block align-text-bottom mr-1">
																			{#if fileChange.action === 'CREATED'}
																				<Icon icon="material-symbols:add-circle-outline" class="text-success-500 text-lg" />
																			{:else if fileChange.action === 'DELETED'}
																				<Icon icon="material-symbols:delete-outline" class="text-error-500 text-lg" />
																			{/if}
																		</span>
																		<span class="font-mono font-bold mr-1">{fileChange.fileName}</span>
																		{#if fileChange.comment}
																			<span class="opacity-70 break-all whitespace-pre-wrap">- {fileChange.comment}</span>
																		{/if}
																	</div>
																{/each}
															</div>
														</svelte:fragment>
													</AccordionItem>
												</Accordion>
											{/if}
										</section>
									</div>
								{/each}
							{/if}
						</div>
					{/await}
				{/if}
			</svelte:fragment>
		</TabGroup>
	</div>

	{#key pubView.publication.id}
		<!--   RIGHT SINGLE 1/4 COLUMN (desktop only, below lg its content is in the block under the title)   -->
		<div class="hidden lg:flex flex-col gap-4">
			<img src={imgSrc ? imgSrc : defaultCoverPicturePath } alt="Cover" class="w-full max-h-[400px] object-cover border rounded select-none" draggable="false"/>
			<div class="flex flex-col gap-2">
				<UserProp role="Publisher"
						  userPhotoUrl={pubView.publication.publisher.profilePicData}
						  view="material"
						  bind:user={pubView.publication.publisher}
						  subject={pubView.publication}/>

				{#if otherMaintainers.length <= MAINTAINER_CARDS_LIMIT}
					{#each otherMaintainers as maintainer (maintainer.id)}
						<UserProp role="Maintainer" userPhotoUrl={maintainer.profilePicData}
								  view="material" user={maintainer} subject={pubView.publication} />
					{/each}
				{:else}
					<MaintainersPreview maintainers={otherMaintainers} subject={pubView.publication} />
				{/if}
			</div>

			{#if pubView.publication.course !== null}
				<div class="text-surface-700 text-sm">
					<span>Part of the</span>
					<a href={`/courses/${pubView.publication.course.courseName}`} class="font-semibold text-primary-600 hover:underline">{pubView.publication.course.courseName}</a>
					<span>course</span>
				</div>
			{/if}

			{#if circuitContributors.length > 0}
				<ContributorsPreview contributors={circuitContributors} />
			{/if}
		</div>
	{/key}
</div>

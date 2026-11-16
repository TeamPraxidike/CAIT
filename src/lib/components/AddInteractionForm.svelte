<script lang="ts">
	import { createEventDispatcher, onMount } from 'svelte';
	import { enhance, applyAction } from '$app/forms';
	import type { User } from '@prisma/client';

	let originalHeight: string;


	export let addComment: boolean;
	export let commentId = 0;
	export let display = 'flex';
	export let publicationId = 0;
	export let publisher: User & { profilePicData: string };

	let userId = publisher.id || 0;

	let text = addComment ? 'Comment' : 'Reply';
	let commentText = '';
	let textarea: HTMLTextAreaElement;

	function adjustHeight() {
		textarea.style.height = 'auto';
		textarea.style.height = textarea.scrollHeight + 'px';
	}

	function handleCancel() {
		commentText = '';
		textarea.style.height = originalHeight;
		dispatch('cancelEventForum');

	}

	const dispatch = createEventDispatcher();

	/*
		dispatch an event with info needed to create a placeholder comment and save comment in the database
	 */
	function addCommentHandle(content: any) {
		dispatch('addedReply', { content: content });

		commentText = '';
		textarea.style.height = originalHeight;
	}

	onMount(() => {
		originalHeight = getComputedStyle(textarea).height;
	})
	;

	const defaultProfilePicturePath = "/defaultProfilePic/profile.jpg"

</script>


<!-- a reply form is indented like the replies themselves (see Comment.svelte) -->
<div class="{addComment ? '' : 'ml-6 md:ml-16'} {display} mb-2 gap-2 items-start"
	 data-testid={addComment ? undefined : 'reply-form'}>
	<img class="w-10 h-10 md:w-14 md:h-14 rounded-full border flex-none"
		 src={publisher.profilePicData ? publisher.profilePicData : defaultProfilePicturePath}
		 alt="Your avatar" />
	<!-- one box: the text on top (grows while typing), the buttons always on the row below,
	     so the box never changes shape on focus -->
	<form method="POST"
		  class="flex-1 min-w-0 flex flex-col rounded-lg border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-800 focus-within:border-primary-500"
		  use:enhance={({ formData }) => {
        formData.append('userId',userId.toString());
				formData.append('isComment', addComment.toString());
				formData.append('commentId', commentId.toString());
				formData.append('publicationId', publicationId.toString());

				return async ({ result}) => {
					// `result` is an `ActionResult` object
						if (result.type === 'success') {
							let content = result.data?.content;
							//console.log(typeof content)
							addCommentHandle(content);
						} else {
							alert('Failed to submit form')
							await applyAction(result);
						}
				};
      }}>
			<textarea
				name="comment"
				bind:this={textarea}
				class="w-full bg-transparent border-0 resize-none overflow-hidden rounded-lg px-3 pt-2 pb-1 text-surface-800 dark:text-surface-50 focus:ring-0"
				placeholder="{addComment ? 'Start a discussion...' : 'Write a response...'}"
				rows="1"
				bind:value={commentText}
				on:input={adjustHeight}></textarea>

		<div class="flex justify-end gap-2 px-2 pb-2">
			<button
				class="variant-soft-surface px-3 py-1.5 text-sm rounded-lg hover:variant-filled-surface"
				type="button" on:click={handleCancel}>Cancel
			</button>
			<!-- disabled while empty, since the button is always visible now -->
			<button
				class="variant-soft-primary px-3 py-1.5 text-sm rounded-lg hover:variant-filled-primary disabled:opacity-50 disabled:pointer-events-none"
				type="submit" formaction="?/comment" disabled={commentText.trim() === ''}>{text}
			</button>
		</div>
	</form>
</div>
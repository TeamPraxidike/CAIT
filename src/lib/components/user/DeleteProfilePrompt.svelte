<script lang="ts">
	import { getModalStore, type ModalSettings } from '@skeletonlabs/skeleton';

	const modalStore = getModalStore();

	let onConfirmFn: (() => void | Promise<void>) | null = null;

	const modal: ModalSettings = {
		type: 'confirm',
		title: 'Delete your account',
		// keep in line with what DELETE /api/user/[id] really does (it also deletes the user's publications, see CAI-213)
		body: `This permanently deletes your account and your publications. This cannot be undone. If you're sure, confirm below.`,
		buttonTextSubmit: 'Delete account',
		buttonTextCancel: 'Cancel',
		response: async (confirmed: boolean) => {
			if (confirmed && onConfirmFn) {
				await onConfirmFn();
			}
			onConfirmFn = null;
		}
	};

	/**
	 * Open the delete profile prompt.
	 * params.onConfirm will be called if the user confirms.
	 */
	export function open(params?: { onConfirm?: () => void | Promise<void> }) {
		onConfirmFn = params?.onConfirm ?? null;
		modalStore.trigger(modal);
	}
</script>

<!-- This component is designed to be opened via the exported `open()` function,
	 which triggers Skeleton's modal system. For inline use, call open() from
	 a parent component and provide an `onConfirm` callback that performs the
	 deletion (e.g. submits the form or calls the API). -->

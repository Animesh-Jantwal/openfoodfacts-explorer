<script lang="ts">
	import { refreshAll } from '$app/navigation';

	import { _ } from '#lib/i18n/index.js';
	import { fileToBase64, uploadImageV3 } from '#lib/api.js';
	import { getToastCtx } from '#lib/stores/toasts.js';
	import { userInfo } from '#lib/stores/user.js';
	import { trackOffEvent } from '#lib/analytics.js';

	import IconMdiUpload from '@iconify-svelte/mdi/upload';

	type Props = {
		productCode: string;
		imageType: 'ingredients' | 'nutrition' | 'packaging';
		language: string;
		message: string;
	};

	let { productCode, imageType, language, message }: Props = $props();

	const messageId = $props.id();
	const toast = getToastCtx();

	let fileInput: HTMLInputElement | undefined = $state();
	let isUploading = $state(false);

	async function upload(file: File) {
		if ($userInfo == null) {
			toast.warning(
				$_('product.edit.images.toast.login_required', {
					default: 'Please log in to upload images.'
				})
			);
			return;
		}

		isUploading = true;
		try {
			const base64Data = await fileToBase64(file);
			const { data, error } = await uploadImageV3(
				fetch,
				productCode,
				base64Data,
				`${imageType}_${language}`
			);

			if (error || !data) {
				toast.error(
					$_('product.edit.images.toast.upload_failed_generic', {
						default: 'Upload failed. Please try again.'
					})
				);
				return;
			}

			if (data.status !== 'success' && data.status !== 'success_with_warnings') {
				const errors = data.errors?.length ? data.errors.join(', ') : 'Unknown error';
				toast.error(
					$_('product.edit.images.toast.upload_failed', {
						values: { error: errors },
						default: 'Upload failed: {error}'
					})
				);
				return;
			}

			if (data.warnings?.[0]?.message?.id === 'image_already_uploaded') {
				toast.warning(
					$_('product.edit.images.toast.already_uploaded', {
						default:
							'This image was already uploaded; reusing the existing photo to replace the active one.'
					})
				);
			} else {
				toast.success(
					$_('product.edit.images.toast.upload_success', {
						default: 'Image uploaded successfully.'
					})
				);
			}

			trackOffEvent('contribution', 'image_upload_succeeded', imageType);
			await refreshAll();
		} catch (err) {
			console.error('Image upload failed:', err);
			toast.error(
				$_('product.edit.images.toast.upload_error', {
					default: 'Image upload failed. Please try again.'
				})
			);
		} finally {
			isUploading = false;
		}
	}

	function onFileSelected(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		e.currentTarget.value = '';
		if (file) upload(file);
	}
</script>

<div class="mb-4 alert alert-vertical text-sm alert-warning sm:alert-horizontal sm:text-base">
	<span id={messageId}>{message}</span>
	<input
		bind:this={fileInput}
		type="file"
		accept="image/*"
		class="hidden"
		disabled={isUploading}
		onchange={onFileSelected}
	/>
	<button
		type="button"
		class="btn btn-outline btn-sm"
		aria-describedby={messageId}
		disabled={isUploading}
		onclick={() => fileInput?.click()}
	>
		{#if isUploading}
			<span class="loading h-4 w-4 loading-spinner" aria-hidden="true"></span>
			{$_('product.edit.images.uploading', { default: 'Uploading...' })}
		{:else}
			<IconMdiUpload class="h-4 w-4" aria-hidden="true" />
			{$_('product.edit.images.upload_photo', { default: 'Upload photo' })}
		{/if}
	</button>
</div>

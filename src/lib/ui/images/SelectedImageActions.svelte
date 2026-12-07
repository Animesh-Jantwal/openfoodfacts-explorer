<script lang="ts">
	import { tick } from 'svelte';
	import { refreshAll } from '$app/navigation';

	import { _ } from '#lib/i18n/index.js';
	import type { Product, ProductImage, RawImage } from '#lib/api.js';
	import {
		createImageSelectionWithCrop,
		getProductImageUrl,
		selectAndCropImagesV3,
		unselectImageV3
	} from '#lib/api/product.js';
	import { IMAGE_REPORT_URL } from '#lib/const.js';
	import { getLanguageName } from '#lib/languages.js';
	import { getToastCtx } from '#lib/stores/toasts.js';
	import { trackOffEvent } from '#lib/analytics.js';
	import { toImageGenerationParameters, type ImageEditData } from '#lib/utils/imageEdit.js';

	import PhotoEditDialog from './PhotoEditDialog.svelte';

	import IconMdiPencil from '@iconify-svelte/mdi/pencil';
	import IconMdiImageRemove from '@iconify-svelte/mdi/image-remove';

	type Props = {
		product: Product;
		imageType: 'front' | 'ingredients' | 'nutrition' | 'packaging';
		language: string;
	};

	let { product, imageType, language }: Props = $props();

	const toast = getToastCtx();

	const image = $derived.by((): ProductImage | null => {
		const imageName = `${imageType}_${language}`;
		const selected = product.images?.[imageName];
		if (!selected || !('imgid' in selected)) return null;

		const imgid = parseInt(selected.imgid, 10);
		const url = getProductImageUrl(product.code, imageName, product.images);
		if (isNaN(imgid) || !url) return null;

		const label = imageType.charAt(0).toUpperCase() + imageType.slice(1);
		const original = product.images[imgid] as RawImage | undefined;

		return {
			url,
			alt: `${label} photo for ${getLanguageName(language)}`,
			type: label,
			imgid,
			typeId: imageType,
			uploaded_t: original?.uploaded_t ?? 0,
			uploader: original?.uploader ?? 'unknown'
		};
	});

	let dialog: PhotoEditDialog | undefined = $state();
	let isEditing = $state(false);
	let isSaving = $state(false);
	let isUnselecting = $state(false);

	async function openEditor() {
		if (isEditing) closeEditor();
		await tick();
		isEditing = true;
		await tick();
		dialog?.openModal();
	}

	function closeEditor() {
		dialog?.closeModal();
		isEditing = false;
	}

	async function save({ cropData, rotationAngle }: ImageEditData) {
		if (!image || isSaving) return;

		isSaving = true;
		try {
			const { error } = await selectAndCropImagesV3(
				fetch,
				product.code,
				createImageSelectionWithCrop(
					imageType,
					language,
					image.imgid,
					toImageGenerationParameters(cropData, rotationAngle)
				)
			);
			if (error) throw new Error(error);

			toast.success(
				$_('product.edit.images.toast.save_success', { default: 'Image saved successfully!' })
			);
			trackOffEvent('contribution', 'image_crop_saved', imageType);
			closeEditor();
			await refreshAll();
		} catch (error) {
			console.error('Error saving image:', error);
			toast.error(
				$_('product.edit.images.toast.process_error', {
					values: { error: error instanceof Error ? error.message : 'Unknown error' },
					default: 'Error processing image: {error}. Please try again.'
				})
			);
		} finally {
			isSaving = false;
		}
	}

	async function unselect() {
		if (isUnselecting) return;

		isUnselecting = true;
		try {
			const { error } = await unselectImageV3(fetch, product.code, imageType, language);
			if (error) {
				console.warn('Image unselect failed:', error);
				toast.error(
					$_('product.edit.images.toast.unselect_failed', {
						default: 'Failed to unselect image. Please try again.'
					})
				);
				return;
			}

			toast.success(
				$_('product.edit.images.toast.unselect_success', {
					default: 'Image unselected successfully.'
				})
			);
			trackOffEvent('contribution', 'image_unselected', imageType);
			closeEditor();
			await refreshAll();
		} catch (error) {
			console.error('Error unselecting image:', error);
			toast.error(
				$_('product.edit.images.toast.unselect_error', {
					default: 'Error unselecting image. Please try again.'
				})
			);
		} finally {
			isUnselecting = false;
		}
	}
</script>

{#if image}
	<button
		type="button"
		class="btn btn-outline btn-sm"
		disabled={isSaving || isUnselecting}
		onclick={openEditor}
	>
		<IconMdiPencil class="h-4 w-4" aria-hidden="true" />
		{$_('product.edit.images.edit_photo', { default: 'Edit Photo' })}
	</button>
	<button
		type="button"
		class="btn btn-outline btn-error btn-sm"
		disabled={isSaving || isUnselecting}
		onclick={unselect}
	>
		{#if isUnselecting}
			<span class="loading h-4 w-4 loading-spinner" aria-hidden="true"></span>
			{$_('product.edit.images.unselecting', { default: 'Unselecting...' })}
		{:else}
			<IconMdiImageRemove class="h-4 w-4" aria-hidden="true" />
			{$_('product.edit.images.unselect_image', { default: 'Unselect Image' })}
		{/if}
	</button>

	{#if isEditing}
		<PhotoEditDialog
			bind:this={dialog}
			{image}
			reportImageUrl={IMAGE_REPORT_URL(product.code, image.imgid)}
			{isSaving}
			onSave={save}
			onImageUnselected={unselect}
			onClose={() => (isEditing = false)}
		/>
	{/if}
{/if}

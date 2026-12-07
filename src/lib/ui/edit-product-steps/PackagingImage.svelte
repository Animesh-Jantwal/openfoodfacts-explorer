<script lang="ts">
	import { _ } from '#lib/i18n/index.js';
	import ImageButton from '../ImageButton.svelte';
	import MissingImageUpload from './MissingImageUpload.svelte';

	type Props = {
		src: string | null | undefined;
		productCode: string;
		alt: string;
		language: string;
	};

	let { src, productCode, alt, language }: Props = $props();
</script>

<div class="mb-4">
	{#if src != null}
		<ImageButton {src} {productCode} {alt} />
	{:else}
		<MissingImageUpload
			{productCode}
			imageType="packaging"
			{language}
			message={$_('product.edit.packaging_component.no_packaging_image', {
				default: 'No packaging photo available'
			})}
		/>
	{/if}
</div>

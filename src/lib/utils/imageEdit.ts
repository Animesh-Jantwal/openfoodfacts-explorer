import type { ImageGenerationParameters } from '#lib/api/product.js';

export type CropData = {
	x: number;
	y: number;
	width: number;
	height: number;
	rotate: number;
	scaleX: number;
	scaleY: number;
};

export type ImageEditData = {
	cropData: CropData;
	rotationAngle: number;
};

export function toImageGenerationParameters(
	cropBox: Pick<CropData, 'x' | 'y' | 'width' | 'height'>,
	rotationAngle: number
): ImageGenerationParameters {
	const hasCropData = cropBox.width > 0 && cropBox.height > 0;

	return {
		angle: rotationAngle,
		normalize: true,
		white_magic: false,
		...(hasCropData && {
			x1: Math.round(cropBox.x),
			y1: Math.round(cropBox.y),
			x2: Math.round(cropBox.x + cropBox.width),
			y2: Math.round(cropBox.y + cropBox.height)
		})
	};
}

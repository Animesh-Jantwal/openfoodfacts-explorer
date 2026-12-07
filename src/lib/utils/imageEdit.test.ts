import { describe, expect, it } from 'vitest';

import { toImageGenerationParameters } from './imageEdit';

describe('toImageGenerationParameters', () => {
	it('sends the rotation without coordinates when nothing is cropped', () => {
		expect(toImageGenerationParameters({ x: 0, y: 0, width: 0, height: 0 }, 90)).toEqual({
			angle: 90,
			normalize: true,
			white_magic: false
		});
	});

	it('converts the crop box to rounded corner coordinates', () => {
		expect(
			toImageGenerationParameters({ x: 10.4, y: 20.6, width: 100.2, height: 50.5 }, 0)
		).toEqual({
			angle: 0,
			normalize: true,
			white_magic: false,
			x1: 10,
			y1: 21,
			x2: 111,
			y2: 71
		});
	});

	it('ignores a crop box with no area', () => {
		expect(toImageGenerationParameters({ x: 5, y: 5, width: 40, height: 0 }, 180)).toEqual({
			angle: 180,
			normalize: true,
			white_magic: false
		});
	});
});

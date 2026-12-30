import { expect, test, type Page } from '@playwright/test';
import { blockExternalHosts } from './helpers';

test.use({ serviceWorkers: 'block' });

const SEARCH_API = 'http://localhost:4010/search';

const button = (page: Page, name: string) =>
	page.getByRole('button', { name, exact: true }).filter({ visible: true });

const urlParams = (page: Page) => Object.fromEntries(new URL(page.url()).searchParams);

async function sortByRecentlyAdded(page: Page) {
	await page.locator('summary', { hasText: 'Most scanned products' }).click();
	await button(page, 'Recently added products').click();
}

test.beforeEach(async ({ page }) => {
	await blockExternalHosts(page);
	await page.route(SEARCH_API, (route) =>
		route.fulfill({
			headers: {
				'access-control-allow-origin': 'http://localhost:4173',
				'access-control-allow-credentials': 'true'
			},
			json: { hits: [], count: 48, page: 1, page_count: 2, page_size: 24 }
		})
	);

	await page.goto('/');
	await page.waitForLoadState('networkidle');
	await page.evaluate(() => {
		const link = document.createElement('a');
		link.href = '/search?q=chocolate AND brands:("Lindt")';
		document.body.append(link);
		link.click();
	});
});

test('changing the sort order applies a pending filter change', async ({ page }) => {
	await button(page, 'Remove Lindt filter').click();
	await sortByRecentlyAdded(page);

	await expect
		.poll(() => urlParams(page))
		.toEqual({ q: 'chocolate', page: '1', sort_by: '-created_t' });
});

test('changing the page applies a pending filter change from page 1', async ({ page }) => {
	await button(page, 'Remove Lindt filter').click();
	await page.getByRole('link', { name: '2', exact: true }).first().click();

	await expect.poll(() => urlParams(page)).toEqual({ q: 'chocolate', page: '1' });
});

test('changing the sort order keeps a filter change that is still loading', async ({ page }) => {
	await expect(button(page, 'Clear All')).toBeVisible();
	await page.route(SEARCH_API, () => {}, { times: 1 });

	await button(page, 'Clear All').click();
	await sortByRecentlyAdded(page);

	await expect
		.poll(() => urlParams(page))
		.toEqual({ q: 'chocolate', page: '1', sort_by: '-created_t' });
});

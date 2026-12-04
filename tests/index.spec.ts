import { expect, test } from './fixtures';
import { loginContext } from './utils/auth';
import { waitForHydration } from './utils/hydration';
import { createPost, deletePost } from './utils/posts';

test.describe('home page', () => {
	test('shows a spinner instead of a zero count while posts load', async ({ page }) => {
		await page.goto('/about');
		await waitForHydration(page);
		await page.route('**/api/blog/list', async (route) => {
			await new Promise((resolve) => setTimeout(resolve, 1000));
			await route.continue();
		});
		await page.getByRole('link', { name: 'Home' }).first().click();
		await expect(page.getByRole('status', { name: 'Loading' }).first()).toBeVisible();
		await expect(page.getByText(/total post/)).toHaveCount(0);
		await expect(page.getByText(/total post/)).toBeVisible({ timeout: 5000 });
	});

	test('the search palette closes from its close button', async ({ page }) => {
		await page.goto('/');
		await waitForHydration(page);
		await page.getByRole('button', { name: 'Search Posts' }).click();
		const search = page.getByPlaceholder('Search Posts...');
		await expect(search).toBeVisible();
		await page.getByRole('button', { name: 'Close' }).click();
		await expect(search).toBeHidden();
	});

	test('a search result opens its post and closes the palette', async ({ page, request }) => {
		const title = `Palette Result ${Date.now()}`;
		const post = await createPost(request, {
			title,
			slug: `palette-${Date.now()}`,
			content: 'A post the search palette should find and open.'
		});

		try {
			await page.goto('/');
			await waitForHydration(page);
			await page.getByRole('button', { name: 'Search Posts' }).click();
			await page.getByPlaceholder('Search Posts...').fill(title);

			const palette = page.locator('[role="dialog"][data-slot="content"]');
			await palette.getByText(title, { exact: true }).click();
			await expect(page).toHaveURL(new RegExp(`${post.slug}$`));
			await expect(palette).toHaveCount(0);
		} finally {
			await deletePost(request, post.id);
		}
	});

	test('settings shows a spinner until the form loads', async ({ context, page }) => {
		await loginContext(context);
		await page.goto('/');
		await waitForHydration(page);
		await page.route('**/api/settings', async (route) => {
			await new Promise((resolve) => setTimeout(resolve, 1000));
			await route.continue();
		});
		await page.getByRole('button', { name: 'Settings' }).click();
		await expect(page.getByRole('status', { name: 'Loading' }).first()).toBeVisible();
		await expect(page.getByLabel('Site Name')).toHaveCount(0);
		await expect(page.getByLabel('Site Name')).toBeVisible({ timeout: 5000 });
	});

	test('renders site name and primary actions', async ({ page }) => {
		await page.goto('/');
		await page.waitForLoadState('networkidle');
		await expect(page).toHaveTitle(/blog/i);
		await expect(page.getByRole('button', { name: /log in/i })).toBeVisible();
	});

	test('login modal opens and closes', async ({ page }) => {
		await page.goto('/');
		await page.waitForLoadState('networkidle');
		await waitForHydration(page);
		await page.getByRole('button', { name: /log in/i }).click();
		await expect(page.getByPlaceholder('Username')).toBeVisible({ timeout: 5000 });
		await expect(page.getByPlaceholder('Password')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(page.getByPlaceholder('Password')).toBeHidden({ timeout: 5000 });
	});
});

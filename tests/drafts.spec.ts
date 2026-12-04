import { expect, test } from './fixtures';
import { loginContext } from './utils/auth';
import { waitForHydration } from './utils/hydration';

test.describe('drafts', () => {
	test('a saved draft loads back into a new post', async ({ context, page }) => {
		const title = `Draft Round Trip ${Date.now()}`;
		const body = 'A draft body that should come back when the draft is loaded.';
		await loginContext(context);

		await page.goto('/');
		await waitForHydration(page);
		await page.getByRole('button', { name: /new post/i }).click();
		await page.getByPlaceholder('Enter post title').fill(title);
		await page.locator('.ProseMirror').click();
		await page.keyboard.type(body);
		await page.getByRole('button', { name: 'Save Draft' }).click();
		await expect(page.getByText('Draft Saved', { exact: true })).toBeVisible();

		await page.goto('/');
		await waitForHydration(page);
		await page.getByRole('button', { name: /new post/i }).click();
		await expect(page.getByPlaceholder('Enter post title')).toHaveValue('');

		await page.getByRole('button', { name: 'Load Draft' }).click();
		await page.getByText(title, { exact: true }).click();

		await expect(page.getByText('Draft Loaded', { exact: true })).toBeVisible();
		await expect(page.getByPlaceholder('Enter post title')).toHaveValue(title);
		await expect(page.locator('.ProseMirror')).toContainText(body);
	});
});

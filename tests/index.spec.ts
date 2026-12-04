import { expect, test } from './fixtures';
import { waitForHydration } from './utils/hydration';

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

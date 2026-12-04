import { expect, test } from './fixtures';
import { waitForHydration } from './utils/hydration';
import { createPost, deletePost } from './utils/posts';

test.describe('browse by tag', () => {
	test('tags are grouped by letter and show a post count', async ({ page, request }) => {
		const stamp = Date.now();
		const tag = `Tagcount${stamp}`;
		const posts = [];
		try {
			for (const n of [1, 2]) {
				posts.push(
					await createPost(request, {
						title: `Tag count ${n} ${stamp}`,
						slug: `tag-count-${n}-${stamp}`,
						content: `A post with a shared tag, number ${n}, long enough to pass validation.`,
						tags: [tag]
					})
				);
			}

			await page.goto('/tags');
			await waitForHydration(page);
			await expect(page.getByRole('heading', { name: 'T', exact: true })).toBeVisible();
			await expect(page.getByText(`${tag} (2)`)).toBeVisible();
		} finally {
			for (const post of posts) await deletePost(request, post.id);
		}
	});

	test('selecting a tag keeps only the posts that have it', async ({ page, request }) => {
		const stamp = Date.now();
		const tag = `Tagfilter${stamp}`;
		const tagged = await createPost(request, {
			title: `Tagged ${stamp}`,
			slug: `tagged-${stamp}`,
			content: 'A post with the filter tag, long enough to pass validation.',
			tags: [tag]
		});
		const untagged = await createPost(request, {
			title: `Untagged ${stamp}`,
			slug: `untagged-${stamp}`,
			content: 'A post without the filter tag, long enough to pass validation.'
		});

		try {
			await page.goto('/tags');
			await waitForHydration(page);
			await page.getByText(`${tag} (1)`).getByRole('checkbox').click();

			await expect(page.getByText(`Tagged ${stamp}`).first()).toBeVisible();
			await expect(page.getByText(`Untagged ${stamp}`)).toHaveCount(0);
		} finally {
			await deletePost(request, tagged.id);
			await deletePost(request, untagged.id);
		}
	});
});

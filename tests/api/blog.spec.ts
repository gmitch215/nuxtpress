import { expect, test } from '../fixtures';
import { loginViaApi } from '../utils/auth';
import { deletePost, listPosts } from '../utils/posts';
import { createUser, deleteUser } from '../utils/users';

test.describe('blog API', () => {
	test('color is stored, bad colors are rejected, only admins can pin', async ({ request }) => {
		const author = await createUser(request);
		const stamp = Date.now();
		const content = 'Pinning and accent color test content, long enough to pass validation.';

		await loginViaApi(request);
		const badColor = await request.post('/api/blog/create', {
			data: {
				post: { title: 'Bad Color', slug: `bad-color-${stamp}`, content, tags: [], color: 'red' }
			}
		});
		expect(badColor.status()).toBe(400);

		const colored = await (
			await request.post('/api/blog/create', {
				data: {
					post: {
						title: 'Colored',
						slug: `colored-${stamp}`,
						content,
						tags: [],
						color: '#ff0000'
					}
				}
			})
		).json();

		await loginViaApi(request, author);
		const authorPinned = await (
			await request.post('/api/blog/create', {
				data: {
					post: {
						title: 'Author Pin',
						slug: `author-pin-${stamp}`,
						content,
						tags: [],
						pinned: true
					}
				}
			})
		).json();

		await loginViaApi(request);
		const adminPinned = await (
			await request.post('/api/blog/create', {
				data: {
					post: { title: 'Admin Pin', slug: `admin-pin-${stamp}`, content, tags: [], pinned: true }
				}
			})
		).json();

		try {
			const found = await (
				await request.get('/api/blog/find', { params: { slug: `colored-${stamp}` } })
			).json();
			expect(found.color).toBe('#ff0000');

			const authorFound = await (
				await request.get('/api/blog/find', { params: { slug: `author-pin-${stamp}` } })
			).json();
			expect(authorFound.pinned).toBe(false);

			const ids = (await listPosts(request)).map((post: { id: string }) => post.id);
			expect(ids.indexOf(adminPinned.id)).toBeLessThan(ids.indexOf(colored.id));
		} finally {
			await deletePost(request, colored.id);
			await deletePost(request, authorPinned.id);
			await deletePost(request, adminPinned.id);
			await deleteUser(request, author.id);
		}
	});

	test('a post saved without a color stores none', async ({ request }) => {
		await loginViaApi(request);
		const slug = `no-color-${Date.now()}`;
		const post = await (
			await request.post('/api/blog/create', {
				data: {
					post: {
						title: 'No Color',
						slug,
						content: 'A post without an accent color, long enough to pass validation.',
						tags: []
					}
				}
			})
		).json();

		try {
			const found = await (await request.get('/api/blog/find', { params: { slug } })).json();
			expect(found.color).toBeUndefined();
		} finally {
			await deletePost(request, post.id);
		}
	});

	test('GET /api/blog/list is public and returns array', async ({ request }) => {
		const res = await request.get('/api/blog/list');
		expect(res.ok()).toBe(true);
		expect(Array.isArray(await res.json())).toBe(true);
	});

	test('POST /api/blog/create requires auth', async ({ request }) => {
		const res = await request.post('/api/blog/create', {
			data: {
				post: {
					title: 'Should Reject',
					slug: 'should-reject-anon',
					content: 'Content used to verify anonymous create attempts get a 401 from the API.',
					tags: []
				}
			}
		});
		expect([401, 403]).toContain(res.status());
	});

	test('full create -> find -> list -> delete lifecycle (admin)', async ({ request }) => {
		await loginViaApi(request);

		const slug = `api-life-${Date.now()}`;
		const create = await request.post('/api/blog/create', {
			data: {
				post: {
					title: 'API lifecycle post',
					slug,
					content:
						'A post used to verify the create/find/list/delete cycle returns the expected shapes and the authorId is set automatically.',
					tags: ['api', 'test']
				}
			}
		});
		expect(create.ok()).toBe(true);
		const created = await create.json();
		expect(created.id).toBeTruthy();
		expect(created.slug).toBe(slug);

		const d = new Date(created.created_at);
		const find = await request.get('/api/blog/find', {
			params: {
				slug,
				year: d.getUTCFullYear(),
				month: d.getUTCMonth() + 1,
				day: d.getUTCDate()
			}
		});
		expect(find.ok()).toBe(true);
		const found = await find.json();
		expect(found.title).toBe('API lifecycle post');
		expect(found.author_id).toBeTruthy();
		expect(found.author?.username).toBe('admin');

		const list = await request.get('/api/blog/list');
		const all = await list.json();
		expect(all.find((p: any) => p.slug === slug)).toBeTruthy();

		const del = await request.delete(`/api/blog/remove?id=${created.id}`);
		expect(del.ok()).toBe(true);
	});

	test('GET /api/blog/find returns 404 for unknown slug', async ({ request }) => {
		const d = new Date();
		const res = await request.get('/api/blog/find', {
			params: {
				slug: 'definitely-not-here',
				year: d.getUTCFullYear(),
				month: d.getUTCMonth() + 1,
				day: d.getUTCDate()
			}
		});
		expect(res.status()).toBe(404);
	});

	test('GET /api/blog/find treats slugs that cannot exist as a miss', async ({ request }) => {
		for (const slug of ['\u0000', 'a\u0000b', 'a/b', '../etc', 'UPPER', 'a:b', 'x'.repeat(201)]) {
			const res = await request.get('/api/blog/find', { params: { slug } });
			expect(res.status(), JSON.stringify(slug)).toBe(404);
		}
	});

	test('a null byte in the path is a 404 page, not a server error', async ({ request }) => {
		const res = await request.get('/%00');
		expect(res.status()).toBe(404);
	});

	test('GET /api/blog/find rejects invalid date', async ({ request }) => {
		const res = await request.get('/api/blog/find', {
			params: { slug: 'whatever', year: 'notanumber', month: 99, day: 99 }
		});
		expect(res.status()).toBe(400);
	});

	test('PATCH /api/blog/update requires auth', async ({ request }) => {
		const res = await request.patch('/api/blog/update', {
			data: { post: { id: 'x', title: 'a', slug: 'a', content: 'a', tags: [] } }
		});
		expect([401, 403]).toContain(res.status());
	});

	test('DELETE /api/blog/remove requires id', async ({ request }) => {
		await loginViaApi(request);
		const res = await request.delete('/api/blog/remove');
		expect(res.status()).toBe(400);
	});
});

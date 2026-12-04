import { expect, test } from './fixtures';

const ADMIN = {
	username: 'kvadmin',
	displayName: 'KV Admin',
	password: 'kv-admin-password'
};

// runs on the :8789 server, which has no NUXT_SESSION_PASSWORD: sessions are sealed with the
// password stored in KV, the same path production takes. A 500 from /api/login here means the
// session library is sealing with a secret nothing supplied.
test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({ request }) => {
	const res = await request.post('/api/setup/init', { data: { ...ADMIN, role: 'administrator' } });
	expect([200, 409], `setup returned ${res.status()}`).toContain(res.status());
});

test.describe('sessions without an env-var password', () => {
	test('a login issues a session that later requests accept', async ({ request }) => {
		const login = await request.post('/api/login', {
			data: { username: ADMIN.username, password: ADMIN.password }
		});
		expect(login.status(), await login.text()).toBe(200);

		const verify = await request.get('/api/verify');
		const body = await verify.json();
		expect(body.loggedIn).toBe(true);
		expect(body.user.username).toBe(ADMIN.username);

		const admin = await request.get('/api/admin/users');
		expect(admin.status()).toBe(200);
	});

	test('a wrong password is refused and issues no session', async ({ request }) => {
		const login = await request.post('/api/login', {
			data: { username: ADMIN.username, password: 'not-the-password' }
		});
		expect(login.status()).toBe(401);

		const verify = await request.get('/api/verify');
		expect((await verify.json()).loggedIn).toBe(false);
	});
});

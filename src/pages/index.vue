<template>
	<h1 class="sr-only">{{ settings.name || $config.public.name }}</h1>
	<div class="w-full flex space-x-2 justify-center items-center mt-2">
		<UButton
			icon="mdi:refresh"
			color="neutral"
			variant="outline"
			:loading="refreshing"
			:disabled="refreshing"
			@click="refreshPosts"
			size="lg"
		/>
		<UButton
			icon="mdi:rss"
			color="feed"
			variant="outline"
			@click="feedOpen = true"
			size="lg"
		/>
		<UButton
			v-if="loggedIn"
			icon="mdi:plus"
			color="primary"
			variant="outline"
			size="lg"
			title="New Post"
			@click="newPostOpen = true"
		/>
		<UButton
			v-else
			icon="mdi:account-lock"
			color="primary"
			variant="outline"
			size="lg"
			title="Log In"
			@click="loginOpen = true"
		/>
		<UButton
			v-if="loggedIn"
			icon="material-symbols:settings"
			color="error"
			variant="outline"
			size="lg"
			title="Settings"
			@click="settingsOpen = true"
		/>
		<UButton
			v-if="loggedIn"
			icon="mdi:chart-line"
			color="info"
			variant="outline"
			size="lg"
			title="Analytics"
			@click="analyticsOpen = true"
		/>
		<UButton
			v-if="loggedIn"
			icon="mdi:account-circle"
			color="neutral"
			variant="outline"
			size="lg"
			title="Profile"
			to="/profile"
		/>
		<UButton
			v-if="isAdmin"
			icon="mdi:account-multiple"
			color="team"
			variant="outline"
			size="lg"
			title="Users"
			to="/admin/users"
		/>
		<UButton
			v-if="isAdmin"
			icon="mdi:email-multiple-outline"
			color="mail"
			variant="outline"
			size="lg"
			title="Subscribers"
			to="/admin/subscribers"
		/>
		<UButton
			v-if="loggedIn"
			icon="mdi:logout"
			color="neutral"
			variant="ghost"
			size="lg"
			title="Log out"
			@click="logout"
		/>
	</div>
	<div
		class="w-full flex flex-col my-4"
		v-if="years.length > 0"
	>
		<h2 class="text-lg font-semibold text-center my-1">Browse by Year</h2>
		<div class="w-full flex space-x-2 justify-center items-center">
			<UButton
				v-for="year in years"
				:key="year"
				:to="`/${year}`"
				variant="subtle"
				color="neutral"
				icon="mdi:calendar-edit"
			>
				{{ year }}
			</UButton>
		</div>
	</div>
	<BlogPostGroup
		:posts="posts"
		:loading="loading"
	/>
	<UModal
		v-model:open="loginOpen"
		title="Admin Login"
	>
		<template #body>
			<LoginForm @success="loginOpen = false" />
		</template>
	</UModal>
	<UModal
		v-if="loggedIn"
		v-model:open="newPostOpen"
		title="Create New Blog Post"
		:class="newPostFullscreen ? 'w-screen h-screen max-w-none! max-h-none!' : 'max-w-[90vw] w-full'"
	>
		<template #header>
			<div class="flex items-center justify-between w-full">
				<h3 class="text-lg font-semibold">Create New Blog Post</h3>
				<div class="flex space-x-2">
					<UButton
						:icon="newPostFullscreen ? 'mdi:fullscreen-exit' : 'mdi:fullscreen'"
						color="neutral"
						variant="ghost"
						:title="newPostFullscreen ? 'Exit Fullscreen' : 'Fullscreen'"
						@click="newPostFullscreen = !newPostFullscreen"
					/>
					<UButton
						icon="mdi:close"
						color="neutral"
						variant="ghost"
						title="Close"
						@click="
							newPostOpen = false;
							newPostFullscreen = false;
						"
					/>
				</div>
			</div>
		</template>
		<template #body>
			<Suspense>
				<LazyBlogForm
					mode="create"
					@cancel="
						newPostOpen = false;
						newPostFullscreen = false;
					"
					@submit="
						newPostOpen = false;
						newPostFullscreen = false;
						refreshPosts();
					"
				/>
				<template #fallback>
					<LoadingSpinner class="mx-auto my-20" />
				</template>
			</Suspense>
		</template>
	</UModal>
	<UModal
		v-if="loggedIn"
		v-model:open="settingsOpen"
		title="Settings"
		class="min-w-140"
	>
		<template #body>
			<Suspense>
				<LazySettingsForm
					@cancel="settingsOpen = false"
					@submit="settingsOpen = false"
				/>
				<template #fallback>
					<LoadingSpinner class="mx-auto my-20" />
				</template>
			</Suspense>
		</template>
	</UModal>
	<UModal
		v-if="loggedIn"
		v-model:open="analyticsOpen"
		title="Analytics"
		class="max-w-[90vw] w-full"
	>
		<template #body>
			<Suspense v-if="analyticsOpen">
				<LazyAnalyticsDashboard />
				<template #fallback>
					<LoadingSpinner class="mx-auto my-20" />
				</template>
			</Suspense>
		</template>
	</UModal>
	<UModal
		v-model:open="feedOpen"
		title="Subscribe"
		class="min-w-120"
	>
		<template #body>
			<div class="flex flex-col gap-2">
				<p class="font-medium text-sm">
					Subscribe to the RSS feed to learn more: {{ description }}
				</p>
				<UInput
					disabled
					:model-value="`${hostname}/feed.xml`"
				/>
				<div class="flex gap-2 w-full">
					<UButton
						color="warning"
						icon="mdi:content-copy"
						@click="copyToClipboard"
						class="w-7/12"
					>
						Copy to Clipboard
					</UButton>

					<UButton
						color="primary"
						:to="`${hostname}/feed.xml`"
						target="_blank"
						icon="mdi:web"
						class="w-5/12"
					>
						View RSS Feed
					</UButton>
				</div>
				<template v-if="settings.subscriptions">
					<USeparator class="my-2" />
					<SubscribeForm />
				</template>
			</div>
		</template>
	</UModal>
</template>

<script setup lang="ts">
const { posts, loading, fetchPosts } = useBlogPosts();
const { loggedIn, isAdmin, logout } = useLogin();
const { settings, fetchSettings } = useSettings();

const config = useRuntimeConfig();
const analyticsOpen = ref(false);

const route = useRoute();
const loginOpen = ref(route.query.login === '1');
const newPostOpen = ref(false);
const settingsOpen = ref(false);
const newPostFullscreen = ref(false);

const refreshing = ref(false);
async function refreshPosts() {
	refreshing.value = true;
	await fetchPosts();
	refreshing.value = false;
}

onMounted(() => {
	// Prefetch settings to avoid delay when opening settings modal
	if (loggedIn.value) {
		fetchSettings().catch(() => {});
	}
});

const years = computed(() => {
	const yearSet = new Set<number>();
	posts.value.forEach((post) => {
		const postDate = new Date(post.created_at);
		yearSet.add(postDate.getUTCFullYear());
	});
	return Array.from(yearSet).sort((a, b) => b - a);
});

const hostname =
	config.public.site_url || (typeof window !== 'undefined' ? window.location.origin : '');
const description = settings.value.description || config.public.description;
const feedOpen = ref(false);

function copyToClipboard() {
	navigator.clipboard.writeText(`${hostname}/feed.xml`);
}
</script>

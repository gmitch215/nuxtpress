<template>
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
	</div>

	<div class="w-full flex flex-col items-center my-3 px-4">
		<h1 class="text-lg font-semibold">Browse by Tag</h1>

		<div class="w-full max-w-2xl mt-4 space-y-4">
			<section
				v-for="group in groups"
				:key="group.letter"
				class="flex gap-4"
			>
				<h2 class="w-6 shrink-0 pt-1 text-lg font-semibold text-muted">{{ group.letter }}</h2>
				<div class="flex flex-wrap gap-2">
					<UBadge
						v-for="tag in group.tags"
						:key="tag"
						:color="tagColor(tag)"
						:variant="selectedTags.includes(tag) ? 'solid' : 'soft'"
						size="lg"
					>
						<UCheckbox
							:model-value="selectedTags.includes(tag)"
							size="sm"
							class="cursor-pointer select-none"
							@update:model-value="(selected) => setSelected(tag, !!selected)"
						/>
						{{ tag }}
						<span class="tabular-nums opacity-70">({{ tagCounts.get(tag) }})</span>
					</UBadge>
				</div>
			</section>
		</div>
	</div>

	<BlogPostGroup :posts="filteredPosts" />
</template>

<script setup lang="ts">
const { posts, fetchPosts } = useBlogPosts();
const { settings } = useSettings();
const config = useRuntimeConfig();

const name = settings.value.name || config.public.name;
useSeoMeta({
	title: `Tags - ${name}`,
	description: `Browse blog posts by tags at ${name}.`,
	ogTitle: `Tags - ${name}`,
	ogDescription: `Browse blog posts by tags at ${name}.`
});
useSchemaOrg([
	defineWebPage({
		name: `Tags - ${name}`,
		description: `Browse blog posts by tags at ${name}.`,
		url: `${config.public.baseURL}/tags`
	})
]);

const tagCounts = computed(() => {
	const counts = new Map<string, number>();
	posts.value.forEach((post) => {
		post.tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1));
	});
	return counts;
});

const groups = computed(() => {
	const byLetter = new Map<string, string[]>();
	Array.from(tagCounts.value.keys())
		.sort((a, b) => a.localeCompare(b))
		.forEach((tag) => {
			const letter = /^[a-z]/i.test(tag) ? tag[0]!.toUpperCase() : '#';
			byLetter.set(letter, [...(byLetter.get(letter) ?? []), tag]);
		});
	return Array.from(byLetter, ([letter, tags]) => ({ letter, tags })).sort(
		(a, b) =>
			Number(a.letter === '#') - Number(b.letter === '#') || a.letter.localeCompare(b.letter)
	);
});

const TAG_COLORS = ['primary', 'info', 'success', 'secondary', 'feed', 'team', 'mail'] as const;
// hashed from the name rather than random, so the server render and the browser pick the same color
function tagColor(tag: string) {
	let hash = 0;
	for (const char of tag) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
	return TAG_COLORS[hash % TAG_COLORS.length];
}

const selectedTags = ref<string[]>([]);
function setSelected(tag: string, selected: boolean) {
	selectedTags.value = selected
		? [...selectedTags.value, tag]
		: selectedTags.value.filter((t) => t !== tag);
}

const filteredPosts = computed(() => {
	if (selectedTags.value.length === 0) {
		return posts.value;
	}
	return posts.value.filter((post) => selectedTags.value.every((tag) => post.tags.includes(tag)));
});

const refreshing = ref(false);
async function refreshPosts() {
	refreshing.value = true;
	await fetchPosts();
	refreshing.value = false;
}
</script>

<template>
	<div class="w-full justify-center px-4 sm:px-6 md:px-8 mt-8">
		<div
			v-if="loading && posts.length === 0"
			class="flex justify-center py-20 text-gray-500"
		>
			<LoadingSpinner />
		</div>
		<template v-else>
			<UBlogPosts
				:orientation="$viewport.isLessOrEquals('mobileMedium') ? 'vertical' : 'horizontal'"
				class="mb-4"
			>
				<LazyUBlogPost
					v-for="(post, index) in displayed"
					:key="post.id"
					:title="post.title"
					:description="post.description"
					:date="post.date"
					:badge="post.badge"
					:to="post.to"
					:class="post.color ? 'border-2' : undefined"
					:style="post.color ? { borderColor: post.color } : undefined"
					hydrate-on-visible
				>
					<template #header>
						<Thumbnail
							:src="post.imageSrc"
							:alt="post.title"
							:eager="index < 2"
							:to="post.to"
						/>
					</template>
				</LazyUBlogPost>
			</UBlogPosts>
			<span class="text-gray-500 light:text-gray-400">{{ displayed.length }} total post(s)</span>
		</template>
	</div>
</template>

<script setup lang="ts">
import { POST_TYPE_ICONS, POST_TYPE_LABELS } from '~/shared/media';
import type { BlogPostSummary } from '~/shared/types';

const props = defineProps<{ posts: BlogPostSummary[]; loading?: boolean }>();
const { urlFor } = usePostUrl();

const displayed = computed(() =>
	props.posts.map((post) => ({
		id: post.id,
		title: post.title,
		description: post.excerpt,
		date: post.created_at,
		badge:
			post.type && post.type !== 'article'
				? {
						label: POST_TYPE_LABELS[post.type],
						icon: POST_TYPE_ICONS[post.type],
						variant: 'subtle' as const
					}
				: post.tags?.[0] || 'General',
		imageSrc: post.thumbnail_url || '/favicon.png',
		to: urlFor(post),
		color: post.color
	}))
);
</script>

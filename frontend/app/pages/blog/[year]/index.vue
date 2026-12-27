<script setup lang="ts">
import { forum } from '~/utils/forum'

definePageMeta({ path: '/blog/:year(\\d+)/index.html', alias: ['/blog/:year(\\d+)/'] })
const year = String(useRoute().params.year)
const posts = forum.articles[year]
if (!posts?.length) throw createError({ statusCode: 404, statusMessage: 'Edition not found' })
useSeoMeta({
  title: `${forum.event.name} ${year} 议题文章 · 格维开源社区`,
  description: `${forum.event.name} ${year} 的 ${posts.length} 场公开分享，按技术方向查阅文章和视频回放。`,
})
</script>

<template>
  <NuxtLayout name="forum" main-id="blog-list-main" root="../../" blog-href="index.html" blog-index>
    <BlogDirectory :year="year" :posts="posts" />
  </NuxtLayout>
</template>

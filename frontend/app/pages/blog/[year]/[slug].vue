<script setup lang="ts">
import { forum } from '~/utils/forum'

definePageMeta({ path: '/blog/:year(\\d+)/:slug.html' })
const { year, slug } = useRoute().params
const posts = forum.articles[String(year)] ?? []
const index = posts.findIndex(article => article.slug === slug)
const post = posts[index]
if (!post) throw createError({ statusCode: 404, statusMessage: 'Article not found' })
useSeoMeta({ title: `${post.title} · ${forum.event.name} ${year}`, description: post.digest })
</script>

<template>
  <NuxtLayout name="forum" main-id="article-main" root="../../" blog-href="index.html">
    <BlogArticle :year="String(year)" :post="post" :previous="posts[index - 1]" :next="posts[index + 1]" />
  </NuxtLayout>
</template>

<script setup lang="ts">
import { activeYear, eventDate, forum } from '~/utils/forum'
import { blogIndexPath } from '#shared/links'

definePageMeta({ alias: ['/index.html'] })
const event = forum.event
const blogHref = forum.articles[activeYear]?.length ? blogIndexPath(activeYear) : undefined
useSeoMeta({
  title: `${event.name} ${activeYear} · 格维开源社区年度技术论坛`,
  description: `${activeYear} 年 ${eventDate.getUTCMonth() + 1} 月 ${eventDate.getUTCDate()} 日，格维开源社区通过${event.platform}举办年度技术论坛。${event.theme.replaceAll('\n', '')}`,
})
useHead({ meta: [{ name: 'msvalidate.01', content: 'B936D7B6A9AB03565B05356475E91930' }] })
</script>

<template>
  <NuxtLayout name="forum" main-id="forum-main" :blog-href="blogHref">
    <template #cover><ForumCover :blog-href="blogHref" /></template>
    <div class="wrap sections">
      <ForumArchive :editions="forum.archive" />
      <ForumTopics :event="event" />
      <ForumSubmission :submission="event.submission" />
    </div>
  </NuxtLayout>
</template>

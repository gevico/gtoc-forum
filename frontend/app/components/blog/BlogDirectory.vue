<script setup lang="ts">
import type { Article } from '#shared/forum'
import { articleFile, replayUrl } from '#shared/links'

const props = defineProps<{ year: string; posts: Article[] }>()
const groups = computed(() => Map.groupBy(props.posts, post => post.category || '其他议题'))
</script>

<template>
  <div class="wrap proceedings">
    <header class="collection-header">
      <h1><em>{{ year }}</em> 议题文章</h1>
      <p>共 {{ posts.length }} 场分享 <a :href="replayUrl" target="_blank" rel="noopener noreferrer">观看完整回放 <span aria-hidden="true">↗</span></a></p>
    </header>
    <section v-for="[category, articles] in groups" :key="category" class="program-group">
      <h2>{{ category }}</h2>
      <ul class="talk-list">
        <li v-for="post in articles" :key="post.slug">
          <div>
            <h3><a :href="articleFile(post.slug)">{{ post.title }}</a></h3>
            <p v-if="post.speaker">{{ post.speaker }}</p>
          </div>
          <a v-if="post.replayUrl" class="replay-link" :href="post.replayUrl" target="_blank" rel="noopener noreferrer" :aria-label="`观看《${post.title}》回放`">看回放 <span aria-hidden="true">↗</span></a>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Article } from '#shared/forum'
import { articleFile } from '#shared/links'
import { forum } from '~/utils/forum'

defineProps<{ year: string; post: Article; previous?: Article; next?: Article }>()
</script>

<template>
  <article class="wrap article-wrap">
    <header class="article-header">
      <a class="back-link" href="index.html"><span aria-hidden="true">←</span> {{ year }} 议题文章</a>
      <h1>{{ post.title }}</h1>
      <p v-if="post.digest" class="article-digest">{{ post.digest }}</p>
      <div class="article-byline">
        <p><span v-if="post.speaker">{{ post.speaker }}</span><time :datetime="post.date">{{ post.date }}</time></p>
        <a v-if="post.replayUrl" class="replay-link" :href="post.replayUrl" target="_blank" rel="noopener noreferrer">观看演讲回放 <span aria-hidden="true">↗</span></a>
      </div>
    </header>
    <div class="article-body" v-html="post.html" />
    <aside class="article-sources">
      <h2>演讲资料</h2>
      <p>{{ forum.event.name }} {{ year }} · <a v-if="post.replayUrl" :href="post.replayUrl" target="_blank" rel="noopener noreferrer">《{{ post.originalTitle }}》</a><template v-else>《{{ post.originalTitle }}》</template></p>
      <p>格维开源社区技术交流 QQ 群 1001220381</p>
    </aside>
    <nav class="article-pager" aria-label="上下篇文章">
      <a v-if="previous" rel="prev" :href="articleFile(previous.slug)"><span>上一篇</span>{{ previous.title }}</a>
      <a v-if="next" rel="next" :href="articleFile(next.slug)"><span>下一篇</span>{{ next.title }}</a>
    </nav>
  </article>
</template>

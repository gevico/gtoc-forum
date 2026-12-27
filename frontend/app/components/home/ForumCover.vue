<script setup lang="ts">
import { activeYear, eventDate, forum } from '~/utils/forum'
import { replayUrl } from '#shared/links'

defineProps<{ blogHref?: string }>()
const event = forum.event
const artwork = event.cover_image ? `url(${JSON.stringify(event.cover_image)})` : undefined
const weekday = new Intl.DateTimeFormat('zh-CN', { weekday: 'short', timeZone: 'UTC' }).format(eventDate)
</script>

<template>
  <section id="overview" class="overview" aria-labelledby="forum-title">
    <div class="wrap hero">
      <div class="hero-main" :class="{ 'has-art': artwork }">
        <div class="hero-copy">
          <p class="organizer">格维开源社区主办</p>
          <h1 id="forum-title"><span>{{ event.name }}</span> <em>{{ activeYear }}</em></h1>
          <p class="hero-theme"><span v-for="(phrase, index) in event.theme.split('\n')" :key="index">{{ phrase }}</span></p>
        </div>
        <div v-if="artwork" class="hero-art" :style="{ backgroundImage: artwork }" aria-hidden="true" />
      </div>
      <div class="hero-foot">
        <div class="event-facts">
          <p class="event-when">
            <time :datetime="event.date">{{ eventDate.getUTCMonth() + 1 }}月{{ eventDate.getUTCDate() }}日 {{ weekday }}</time>
            <span>{{ event.start }}–{{ event.end }}</span>
          </p>
          <p class="event-setting">北京时间 · {{ event.platform }}</p>
        </div>
        <div class="hero-actions">
          <template v-if="blogHref">
            <a class="action" :href="replayUrl" target="_blank" rel="noopener noreferrer">观看回放 <span aria-hidden="true">↗</span></a>
            <a class="action-link" :href="blogHref">阅读文章 <span aria-hidden="true">→</span></a>
          </template>
          <a v-else class="action" href="#submit">申报议题 <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </div>
  </section>
</template>

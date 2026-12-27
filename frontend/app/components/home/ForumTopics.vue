<script setup lang="ts">
import type { ForumEvent } from '#shared/forum'

defineProps<{ event: ForumEvent }>()
</script>

<template>
  <section id="topics" aria-labelledby="topics-title">
    <h2 id="topics-title">技术方向</h2>
    <p class="section-note">每场分享 {{ event.minutes }} 分钟，含约 {{ event.qa_minutes }} 分钟问答。</p>
    <div class="tracks">
      <section v-for="track in event.tracks" :key="track.title" class="track">
        <h3>{{ track.title }}</h3>
        <details v-for="topic in track.topics" :key="topic.title" class="topic">
          <summary>{{ topic.title }}</summary>
          <p>{{ topic.description }}</p>
        </details>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { ArchiveEdition } from '#shared/forum'

defineProps<{ editions: ArchiveEdition[] }>()
</script>

<template>
  <section id="forum-archive" aria-labelledby="archive-title">
    <h2 id="archive-title">会议资料</h2>
    <div class="editions">
      <section v-for="edition in editions" :id="`archive-${edition.year}`" :key="edition.year" class="archive-edition">
        <div class="edition-heading">
          <h3>{{ edition.title }}</h3>
          <span v-if="edition.talkCount">{{ edition.talkCount }} 个议题</span>
        </div>
        <details v-for="(group, index) in edition.groups" :key="index" class="archive-group">
          <summary>{{ group.title }}</summary>
          <div class="archive-content" v-html="group.html" />
        </details>
      </section>
      <p v-if="!editions.length">会议资料将在分享结束后收录。</p>
    </div>
  </section>
</template>

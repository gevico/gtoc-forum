<script setup lang="ts">
import type { ForumEvent } from '#shared/forum'

const props = defineProps<{ submission: ForumEvent['submission'] }>()
const mailto = computed(() => {
  const { email, subject, fields } = props.submission
  const body = Object.entries(fields).map(([label, hint]) => `${label}：${hint}`).join('\r\n\r\n')
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
})
useHead({ script: [{ src: 'assets/forum.js', defer: true }] })
</script>

<template>
  <section id="submit" class="submission" aria-labelledby="submit-title">
    <h2 id="submit-title">邮件投稿</h2>
    <div>
      <div class="submit-tools">
        <a id="compose" :href="mailto" :aria-label="`撰写投稿邮件给 ${submission.email}`">{{ submission.email }} <span aria-hidden="true">↗</span></a>
        <button id="copy-template" type="button">复制模板</button>
      </div>
      <details id="mail-template">
        <summary>投稿邮件格式</summary>
        <dl id="mail-text">
          <div><dt>收件人</dt><dd>{{ submission.email }}</dd></div>
          <div><dt>邮件主题</dt><dd>{{ submission.subject }}</dd></div>
          <div v-for="(hint, label) in submission.fields" :key="label"><dt>{{ label }}</dt><dd>{{ hint }}</dd></div>
        </dl>
      </details>
      <p id="copy-status" class="sr-only" role="status" />
    </div>
  </section>
</template>

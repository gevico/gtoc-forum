<script setup lang="ts">
import { replayUrl } from '#shared/links'

defineProps<{ year: string }>()
</script>

<template>
  <footer class="site-footer">
    <div class="wrap footer-inner">
      <a href="https://gevico.online/">© {{ year }} 格维开源社区</a>
      <nav aria-label="社区链接">
        <a href="https://github.com/gevico/gtoc-forum">论坛仓库</a>
        <a href="https://github.com/gevico/gtoc-forum/issues">论坛讨论</a>
        <a href="https://github.com/gevico">GitHub</a>
        <a :href="replayUrl">Bilibili</a>
        <a href="https://qm.qq.com/q/jIXYyZkQqQ">QQ 群</a>
        <a href="https://t.me/gevico_channel">Telegram</a>
      </nav>
    </div>
  </footer>
</template>

<script setup lang="ts">
const props = defineProps<{ root: string; blogHref?: string; blogIndex?: boolean }>()
const home = computed(() => props.root ? `${props.root}index.html` : '')
</script>

<template>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" :href="`${home}#overview`" aria-label="GTOC Forum 首页">
        <img :src="`${root}assets/gevico.svg`" width="44" height="44" alt=""><span>GEVICO</span>
      </a>
      <nav id="site-nav" aria-label="论坛导航">
        <a :href="`${home}#forum-archive`" aria-label="会议资料"><span class="nav-qualifier">会议</span>资料</a>
        <a v-if="blogHref" :href="blogHref" aria-label="议题文章" :aria-current="blogIndex ? 'page' : undefined"><span class="nav-qualifier">议题</span>文章</a>
        <a :href="`${home}#topics`">技术方向</a>
        <a :href="`${home}#submit`">投稿</a>
      </nav>
    </div>
  </header>
</template>

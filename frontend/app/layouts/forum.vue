<script setup lang="ts">
import { activeYear } from '~/utils/forum'

const props = withDefaults(defineProps<{
  mainId: string
  root?: string
  blogHref?: string
  blogIndex?: boolean
}>(), { root: '' })

useHead(() => ({
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: `${props.root}assets/gevico.svg` },
    { rel: 'stylesheet', href: `${props.root}assets/forum.css` },
  ],
}))
</script>

<template>
  <div>
    <a class="skip-link" :href="`#${mainId}`">跳至主要内容</a>
    <slot name="cover" />
    <AppHeader :root="root" :blog-href="blogHref" :blog-index="blogIndex" />
    <main :id="mainId"><slot /></main>
    <AppFooter :year="activeYear" />
  </div>
</template>

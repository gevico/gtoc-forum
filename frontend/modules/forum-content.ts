import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { addPrerenderRoutes, defineNuxtModule } from '@nuxt/kit'
import { readForum } from '../scripts/content'
import { articleFile, blogIndexPath } from '../shared/links'

export default defineNuxtModule({
  meta: { name: 'forum-content' },
  setup(_, nuxt) {
    const docs = resolve(nuxt.options.rootDir, '../docs')
    const forum = readForum(docs)
    const dataDir = resolve(nuxt.options.rootDir, '.data')
    mkdirSync(dataDir, { recursive: true })
    const pending = join(dataDir, `forum-${process.pid}.json`)
    writeFileSync(pending, JSON.stringify(forum))
    renameSync(pending, join(dataDir, 'forum.json'))

    addPrerenderRoutes(['/'])
    for (const [year, posts] of Object.entries(forum.articles)) {
      addPrerenderRoutes([
        `/${blogIndexPath(year)}`,
        ...posts.map(post => `/blog/${year}/${articleFile(post.slug)}`),
      ])
    }
    nuxt.options.watch.push(docs, /(?:^|\/)docs\/.*\.(?:md|json)$/)
  },
})

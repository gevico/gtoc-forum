import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join, posix } from 'node:path'
import { load } from 'cheerio'
import frontMatter from 'front-matter'
import { marked } from 'marked'
import sanitizeHtml from 'sanitize-html'
import { z } from 'zod'
import { eventSchema, type ArchiveEdition, type Article, type ForumContent } from '../shared/forum'

const metadata = z.object({
  slug: z.string().min(1).optional(),
  title: z.string().optional(),
  orig_title: z.string().optional(),
  speaker: z.string().default(''),
  category: z.string().default(''),
  date: z.union([z.string(), z.date().transform(day => day.toISOString().slice(0, 10))]).optional(),
  bili_url: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).default(''),
  digest: z.string().default(''),
})

function markdown(source: string) {
  const html = sanitizeHtml(marked.parse(source, { async: false }), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'details', 'summary', 'del'],
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      a: ['href', 'title', 'id', 'name', 'target', 'rel'],
      code: ['class'],
      img: ['src', 'alt', 'title', 'width', 'height'],
      td: ['align', 'colspan', 'rowspan'],
      th: ['align', 'colspan', 'rowspan'],
      ol: ['start'],
    },
  })
  return load(html, {}, false)
}

function readIndex(path: string, fallbackTitle: string) {
  const $ = markdown(existsSync(path) ? readFileSync(path, 'utf8') : '')
  const heading = $('h1').first()
  const title = heading.text().trim() || fallbackTitle
  heading.remove()
  return { title, $ }
}

function readArchive(directory: string, year: string): ArchiveEdition {
  const index = readIndex(join(directory, 'index.md'), year)
  const order = index.$('li a[href]').map((_, link) =>
    posix.normalize(index.$(link).attr('href')!).replace(/\/$/, ''),
  ).get()
  const folders = readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'blog')
    .map(entry => entry.name).sort()
  const edition: ArchiveEdition = { year, title: index.title, groups: [], talkCount: 0 }
  for (const name of new Set([...order, ...folders])) {
    if (!folders.includes(name)) continue
    const { title, $ } = readIndex(join(directory, name, 'index.md'), name)
    const html = $.html().trim()
    if (html) {
      edition.groups.push({ title, html })
      edition.talkCount += $.root().children('ul, ol').children('li').length
    }
  }
  return edition
}

function readArticle(path: string, year: string, eventDate: string): Article {
  const { attributes, body } = frontMatter(readFileSync(path, 'utf8'))
  const meta = metadata.parse(attributes)
  const slug = meta.slug ?? basename(path, '.md')
  if (/[\\/?#%]/.test(slug) || ['index', '.', '..'].includes(slug.toLowerCase())) {
    throw new Error(`Invalid article slug in ${path}: ${slug}`)
  }
  const $ = markdown(body)
  $('img').each((_, element) => {
    const image = $(element)
    const src = image.attr('src')
    if (src && !/^(?:[a-z][a-z\d+.-]*:|[/#])/i.test(src)) {
      image.attr('src', posix.join('../../docs', year, 'blog', src))
    }
    image.attr({ loading: 'lazy', decoding: 'async' })
    const parent = image.parent()
    if (parent.is('p') && parent.contents().length === 1) {
      parent.replaceWith($('<figure class="slide-figure"></figure>').append(image))
    }
  })
  $('a[href^="https://"], a[href^="http://"]').attr({ target: '_blank', rel: 'noopener noreferrer' })
  return {
    slug, title: meta.title ?? slug, originalTitle: meta.orig_title ?? meta.title ?? slug,
    speaker: meta.speaker, category: meta.category, date: meta.date ?? eventDate,
    replayUrl: meta.bili_url, digest: meta.digest, html: $.html().trim(),
  }
}

export function readForum(docs: string): ForumContent {
  const years = readdirSync(docs, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && /^\d+$/.test(entry.name))
    .map(entry => entry.name).sort((a, b) => Number(b) - Number(a))
  let event: ForumContent['event'] | undefined
  const archive: ArchiveEdition[] = []
  const articles: Record<string, Article[]> = {}
  for (const year of years) {
    const directory = join(docs, year)
    const config = join(directory, 'forum.json')
    let eventDate = year
    if (existsSync(config)) {
      const edition = eventSchema.parse(JSON.parse(readFileSync(config, 'utf8')))
      if (edition.date.slice(0, 4) !== year) throw new Error(`Event date and year disagree in ${config}`)
      event ??= edition
      eventDate = edition.date
    }
    const edition = readArchive(directory, year)
    if (edition.groups.length) archive.push(edition)
    const blog = join(directory, 'blog')
    if (!existsSync(blog)) continue
    const posts = readdirSync(blog, { withFileTypes: true })
      .filter(entry => entry.isFile() && entry.name.endsWith('.md') && entry.name.toLowerCase() !== 'index.md')
      .map(entry => entry.name).sort()
      .map(file => readArticle(join(blog, file), year, eventDate))
    if (new Set(posts.map(post => post.slug.toLowerCase())).size !== posts.length) {
      throw new Error(`Duplicate article slugs in ${blog}`)
    }
    if (posts.length) articles[year] = posts
  }
  if (!event) throw new Error(`No annual forum.json found in ${docs}`)
  return { event, archive, articles }
}

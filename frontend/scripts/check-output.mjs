import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { load } from 'cheerio'

const root = fileURLToPath(new URL('../.output/public/', import.meta.url))
const data = JSON.parse(await readFile(new URL('../.data/forum.json', import.meta.url), 'utf8'))
const pages = new Map()

async function readPage(path) {
  const file = join(root, path)
  const $ = load(await readFile(file, 'utf8'))
  assert.equal($('main').length, 1, path)
  assert.equal($('h1').length, 1, path)
  pages.set(file, $)
  return $
}

const home = await readPage('index.html')
assert.equal(home('#forum-title').text().trim(), `${data.event.name} ${data.event.date.slice(0, 4)}`)
assert.equal(home('.archive-edition').length, data.archive.length)
assert.equal(home('#compose').attr('href')?.split('?')[0], `mailto:${data.event.submission.email}`)
if (data.event.cover_image) assert((await stat(join(root, data.event.cover_image))).isFile())
for (const [year, posts] of Object.entries(data.articles)) {
  const directory = `blog/${year}`
  const index = await readPage(`${directory}/index.html`)
  assert.equal(index('.talk-list li').length, posts.length, directory)
  for (const post of posts) {
    const $ = await readPage(`${directory}/${post.slug}.html`)
    assert.equal($('h1').text(), post.title)
    assert.equal($('.article-body').length, 1, post.slug)
    if (post.replayUrl) assert.equal($('.article-byline .replay-link').attr('href'), post.replayUrl)
  }
}

const blogPages = paths => paths.filter(path => path.startsWith(`blog${sep}`) && path.endsWith('.html')).sort()
assert.deepEqual(
  blogPages(await readdir(root, { recursive: true })),
  blogPages([...pages.keys()].map(file => relative(root, file))),
  'Published article routes must match the available Markdown',
)

for (const [file, $] of pages) {
  for (const node of $('a[href], link[href], img[src], script[src]')) {
    const value = $(node).attr('href') ?? $(node).attr('src')
    const url = new URL(value, pathToFileURL(file))
    if (url.protocol !== 'file:') continue
    const target = fileURLToPath(url)
    assert(!relative(root, target).startsWith(`..${sep}`), `${file}: ${value} escapes the site`)
    assert((await stat(target)).isFile(), `${file}: ${value} is not a file`)
    if (url.hash && pages.has(target)) {
      const id = decodeURIComponent(url.hash.slice(1))
      assert(pages.get(target)('[id]').toArray().some(el => el.attribs.id === id), `Missing anchor: ${url.href}`)
    }
  }
}
console.log(`已核对 ${root} 中的 ${pages.size} 个页面及其本地链接。`)

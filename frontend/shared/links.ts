export const replayUrl = 'https://space.bilibili.com/483048140/lists/6433029?type=season'

export function blogIndexPath(year: string) {
  return `blog/${year}/index.html`
}

export function articleFile(slug: string) {
  return `${encodeURIComponent(slug)}.html`
}

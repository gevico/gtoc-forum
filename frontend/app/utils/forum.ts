import snapshot from '~~/.data/forum.json'
import type { ForumContent } from '#shared/forum'

export const forum: ForumContent = snapshot
export const eventDate = new Date(`${forum.event.date}T00:00:00Z`)
export const activeYear = String(eventDate.getUTCFullYear())

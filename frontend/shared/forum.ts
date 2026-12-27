import { z } from 'zod'

export const eventSchema = z.object({
  name: z.string().min(1),
  cover_image: z.string().optional(),
  date: z.iso.date(),
  start: z.string(),
  end: z.string(),
  platform: z.string(),
  minutes: z.number(),
  qa_minutes: z.number(),
  theme: z.string(),
  tracks: z.array(z.object({
    title: z.string(),
    topics: z.array(z.object({ title: z.string(), description: z.string() })),
  })),
  submission: z.object({
    email: z.email(),
    subject: z.string(),
    fields: z.record(z.string(), z.string()),
  }),
})

export type ForumEvent = z.infer<typeof eventSchema>

export interface ArchiveEdition {
  year: string
  title: string
  talkCount: number
  groups: { title: string; html: string }[]
}

export interface Article {
  slug: string
  title: string
  originalTitle: string
  speaker: string
  category: string
  date: string
  replayUrl: string
  digest: string
  html: string
}

export interface ForumContent {
  event: ForumEvent
  archive: ArchiveEdition[]
  articles: Record<string, Article[]>
}

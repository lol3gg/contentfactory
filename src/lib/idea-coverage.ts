import type { BrandId, FactoryState, PlannedIdea } from '../types'
import type { QueuedVideo } from './video-queue'

export interface CoverageIdea {
  id: string
  title: string
  day: string
}

export interface DayCoverage {
  day: string
  label: string
  ideas: CoverageIdea[]
}

export interface IdeaCoverage {
  total: number
  days: DayCoverage[]
  daysCovered: number
  warnCount: boolean
  warnDays: boolean
}

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function nextDays(count: number, from = new Date()): Date[] {
  const start = new Date(from)
  start.setHours(12, 0, 0, 0)
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return d
  })
}

function labelDay(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function unpublishedIdeas(
  brandId: BrandId,
  state: FactoryState,
  queue: QueuedVideo[],
): { id: string; title: string; scheduledFor?: string }[] {
  const planned = (state.plannedIdeas ?? []).filter((idea) => idea.brandId === brandId && idea.status !== 'published')
  const chats = (state.ideaChats[brandId] ?? [])
    .filter((m) => m.role === 'user' && !m.commissioned)
    .map((m) => ({ id: m.id, title: m.content }))
  const queued = queue
    .filter((q) => q.brandId === brandId && q.status !== 'Pubblicato' && q.status !== 'Scartato')
    .map((q) => ({ id: q.id, title: q.title }))
  return [
    ...planned.map((idea: PlannedIdea) => ({ id: idea.id, title: idea.title, scheduledFor: idea.scheduledFor })),
    ...chats,
    ...queued,
  ]
}

export function buildCoverage(
  ideas: { id: string; title: string; scheduledFor?: string }[],
  from = new Date(),
): IdeaCoverage {
  const days = nextDays(4, from).map(dayKey)
  const buckets = new Map<string, CoverageIdea[]>(days.map((day) => [day, []]))
  ideas.forEach((idea, index) => {
    const day = idea.scheduledFor && buckets.has(idea.scheduledFor) ? idea.scheduledFor : days[index % days.length]!
    buckets.get(day)!.push({ id: idea.id, title: idea.title, day })
  })
  const covered = days.map((day) => ({
    day,
    label: labelDay(day),
    ideas: buckets.get(day) ?? [],
  }))
  const daysCovered = covered.filter((d) => d.ideas.length > 0).length
  return {
    total: ideas.length,
    days: covered,
    daysCovered,
    warnCount: ideas.length < 10,
    warnDays: daysCovered < 4,
  }
}

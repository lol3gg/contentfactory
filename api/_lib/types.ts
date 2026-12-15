export type BrandId = 'beauty-suite' | 'manny-flow' | 'devology'

export type AgentQueueStatus = 'in_coda' | 'approvato' | 'pubblicato' | 'annullato'

export interface AgentQueueItem {
  id: string
  brand: BrandId
  title: string
  topic: string
  videoUrl: string
  status: AgentQueueStatus
  postUrl?: string
  createdAt: string
  updatedAt: string
}

export const BRAND_IDS: BrandId[] = ['beauty-suite', 'manny-flow', 'devology']

export function isBrandId(v: string): v is BrandId {
  return (BRAND_IDS as string[]).includes(v)
}
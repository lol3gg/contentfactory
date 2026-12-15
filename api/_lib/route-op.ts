import type { VercelRequest } from '@vercel/node'

export function routeSegments(req: VercelRequest, apiPrefix: string): string[] {
  const q = req.query.op
  if (Array.isArray(q) && q.length) return q.map(String)
  if (typeof q === 'string' && q) return [q]
  const path = decodeURIComponent(String(req.url ?? '').split('?')[0] ?? '')
  const tail = path.replace(new RegExp(`^${apiPrefix.replace(/\//g, '\\/')}/?`, 'i'), '')
  return tail.split('/').filter(Boolean)
}
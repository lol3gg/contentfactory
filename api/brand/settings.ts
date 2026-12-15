import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json, requireAgentKey } from '../_lib/http.js'
import { patchWorkspaceState } from '../_lib/workspace-patch.js'
import { publicError } from '../_lib/public-error.js'
import { isBrandId } from '../_lib/types.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST' && req.method !== 'PATCH') return json(res, 405, { error: 'Method not allowed' })
  if (!requireAgentKey(req, res)) return
  const body = (req.body ?? {}) as {
    brandId?: string
    accentOverride?: string
    fontFamily?: string
    logoUrl?: string
    allowedFormats?: string[]
  }
  if (!isBrandId(String(body.brandId ?? ''))) return json(res, 400, { error: 'brand non valido' })
  try {
    await patchWorkspaceState((state) => {
      const settings = (state.brandSettings ?? {}) as Record<string, Record<string, unknown>>
      const current = { ...(settings[body.brandId!] ?? {}) }
      if (typeof body.accentOverride === 'string') current.accentOverride = body.accentOverride
      if (typeof body.fontFamily === 'string') current.fontFamily = body.fontFamily
      if (typeof body.logoUrl === 'string') current.logoUrl = body.logoUrl
      if (Array.isArray(body.allowedFormats)) current.allowedFormats = body.allowedFormats
      settings[body.brandId!] = current
      state.brandSettings = settings
    })
    json(res, 200, { ok: true })
  } catch (error) {
    json(res, 500, { error: publicError(error) })
  }
}

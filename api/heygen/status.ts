import type { VercelRequest, VercelResponse } from '@vercel/node'
import { heygenConfigured, heygenPing } from '../_lib/heygen-server.js'
import { json } from '../_lib/http.js'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const configured = heygenConfigured()
  let live = false
  if (configured) {
    try {
      live = await heygenPing()
    } catch {
      live = false
    }
  }
  json(res, 200, { configured, live })
}
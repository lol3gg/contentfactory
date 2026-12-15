import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json, requireAgentKey } from '../../_lib/http.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' })
  if (!requireAgentKey(req, res)) return
  try {
    const directives = readFileSync(join(process.cwd(), 'docs', 'direttive-creative-beauty-suite.md'), 'utf8')
    json(res, 200, { brand: 'beauty-suite', format: 'markdown', directives })
  } catch (e) {
    json(res, 500, { error: e instanceof Error ? e.message : 'Direttive non disponibili' })
  }
}

import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import { avatarMissing, getAvatarProvider } from '../_lib/avatar-provider.js'
import { publicError } from '../_lib/public-error.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' })
  const provider = getAvatarProvider()
  const missing = avatarMissing()
  if (!provider?.configured()) {
    return json(res, 200, { configured: false, missing, groups: [] })
  }
  try {
    const groupId = String(req.query.groupId ?? '')
    const groups = await provider.listGroups()
    const looks = await provider.listLooks(groupId || undefined)
    json(res, 200, {
      configured: true,
      missing: missing.filter((name) => name !== 'HEYGEN_API_KEY'),
      groups: groups.map((group) => ({
        ...group,
        looks: looks.filter((look) => !group.id || look.groupId === group.id),
      })),
    })
  } catch (error) {
    json(res, 502, { error: publicError(error), groups: [] })
  }
}

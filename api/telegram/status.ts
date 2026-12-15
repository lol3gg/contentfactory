import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import { telegramChatId, telegramConfigured, telegramUsername } from '../_lib/server-env.js'
import { BRAND_IDS } from '../_lib/types.js'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const chat = telegramChatId()
  json(res, 200, {
    ready: BRAND_IDS.every((id) => telegramConfigured(id)),
    chatConfigured: Boolean(chat),
    chatIdSuffix: chat.length > 4 ? chat.slice(-4) : chat ? '****' : '',
    brands: Object.fromEntries(
      BRAND_IDS.map((id) => [
        id,
        {
          username: telegramUsername(id) || (id === 'devology' ? '@devology_cf_bot' : id === 'manny-flow' ? '@maniflow_cf_bot' : '@beautysuite_cf_bot'),
          live: telegramConfigured(id),
        },
      ]),
    ),
  })
}
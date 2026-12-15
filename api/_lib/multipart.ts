import Busboy from 'busboy'
import type { IncomingMessage } from 'node:http'

export type MultipartResult = {
  fields: Record<string, string>
  file?: { buffer: Buffer; filename: string; mimeType: string }
}

export function parseMultipart(req: IncomingMessage): Promise<MultipartResult> {
  return new Promise((resolve, reject) => {
    const fields: Record<string, string> = {}
    let file: MultipartResult['file']
    const bb = Busboy({ headers: req.headers })
    bb.on('field', (name, val) => {
      fields[name] = val
    })
    bb.on('file', (_name, stream, info) => {
      const chunks: Buffer[] = []
      stream.on('data', (d: Buffer) => chunks.push(d))
      stream.on('end', () => {
        file = {
          buffer: Buffer.concat(chunks),
          filename: info.filename || 'video.mp4',
          mimeType: info.mimeType || 'video/mp4',
        }
      })
    })
    bb.on('error', reject)
    bb.on('finish', () => resolve({ fields, file }))
    req.pipe(bb)
  })
}
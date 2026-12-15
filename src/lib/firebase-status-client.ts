export async function workspaceSyncStatus(): Promise<{ admin: boolean; mode: string }> {
  try {
    const res = await fetch('/api/workspace/status')
    if (!res.ok) return { admin: false, mode: 'client' }
    return (await res.json()) as { admin: boolean; mode: string }
  } catch {
    return { admin: false, mode: 'client' }
  }
}
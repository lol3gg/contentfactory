export async function heygenStatus(): Promise<{ configured: boolean; live: boolean }> {
  const res = await fetch('/api/heygen/status')
  if (!res.ok) return { configured: false, live: false }
  return (await res.json()) as { configured: boolean; live: boolean }
}
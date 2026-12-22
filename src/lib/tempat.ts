// Cadangan tempat semasa menaip, dari server (lihat server/tempat.mjs).
export type Tempat = { nama: string; alamat: string }

/** null kalau tak dapat mencari, contohnya tiada internet. */
export async function cariTempat(cari: string, isyarat: AbortSignal): Promise<Tempat[] | null> {
  try {
    const r = await fetch('/api/tempat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cari }), signal: AbortSignal.any([isyarat, AbortSignal.timeout(8000)]) })
    const x: unknown = r.ok ? await r.json() : null
    return Array.isArray(x) ? (x as Tempat[]) : null
  } catch { return null }
}
export const tulisTempat = (t: Tempat) => [t.nama, t.alamat].filter(Boolean).join(', ').slice(0, 160)

// Untuk orang yang jaga server: siapa boleh buat kalendar baru. Kebenaran ini tak boleh diberi dari dalam app.
//   node izin.mjs            senarai setiap keahlian
//   node izin.mjs beri 3     phone ahli nombor 3 boleh buat kalendar
//   node izin.mjs tarik 3    tarik balik
import { existsSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

export function izin(folder, aksi, id) {
  const fail = folder + '/keluarga.db'
  if (!existsSync(fail)) throw new Error('Tiada database di ' + fail)
  if (aksi && !['beri', 'tarik'].includes(aksi)) throw new Error('Guna: beri <nombor> atau tarik <nombor>')
  if (aksi && !/^\d{1,9}$/.test(id ?? '')) throw new Error('Beri nombor ahli dari senarai')
  const db = new DatabaseSync(fail)
  try {
    db.exec('PRAGMA busy_timeout = 3000')
    if (aksi && !db.prepare('UPDATE ahli SET cipta = ? WHERE id = ?').run(aksi === 'beri' ? 1 : 0, +id).changes) throw new Error('Tiada ahli nombor ' + id)
    // Nama ditulis oleh orang lain, jadi aksara kawalan dibuang sebelum dipaparkan dalam terminal
    const teks = (s) => s.replace(/\p{C}/gu, '')
    return db.prepare("SELECT a.id, a.nama, a.admin, a.cipta, a.nampak, coalesce(k.nama, 'Keluarga') kalendar FROM ahli a JOIN keluarga k ON k.id = a.keluarga ORDER BY k.id, a.id").all()
      .map((a) => `${String(a.id).padStart(4)}  ${teks(a.nama)} | ${teks(a.kalendar)}${a.admin ? ' | admin' : ''} | akhir dibuka ${new Date(a.nampak).toISOString().slice(0, 10)}${a.cipta ? ' | BOLEH buat kalendar' : ''}`).join('\n')
  } finally { db.close() }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { console.log(izin(process.env.DATA ?? '/data', ...process.argv.slice(2))) } catch (e) { console.error(e.message); process.exitCode = 1 }
}

// Server keluarga untuk ujian, dengan data sementara
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cipta } from '../server/keluarga.mjs'

const folder = mkdtempSync(join(tmpdir(), 'kalendarku-e2e-'))
cipta(folder, { bebas: 0, terbuka: true }).listen(3002, '127.0.0.1')
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(0))

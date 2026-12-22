import { expect, type Page } from '@playwright/test'

/** Buka roda masa dan pusing setiap lajur ke nilai yang diminta. */
export const putarMasa = async (page: Page, nilai: Record<string, string>) => {
  await medan(page, 'Masa').click()
  for (const [lajur, n] of Object.entries(nilai)) {
    const l = page.getByRole('spinbutton', { name: lajur, exact: true })
    await l.evaluate((e, n) => { const i = [...e.children].findIndex((x) => x.textContent === n); if (i < 0) throw new Error('tiada ' + n); e.scrollTop = i * 44 }, n)
    await expect(l).toHaveAttribute('aria-valuetext', n)
  }
  await page.getByRole('button', { name: 'Siap' }).click()
}
/** Pilih tarikh pada kad Dari atau Sampai. bulan = "2028-04" kalau perlu bertukar bulan. */
export const pilihTarikh = async (page: Page, kad: 'Dari' | 'Sampai', tarikh: string, bulan?: string) => {
  await medan(page, kad).click()
  if (bulan) await page.getByLabel('Bulan dan tahun').selectOption(bulan)
  await page.locator('.pilih-tarikh').getByRole('button', { name: tarikh }).click()
  await expect(page.locator('.pilih-tarikh')).toHaveCount(0)
}
export const medan = (page: Page, nama: string) => page.getByRole('button', { name: new RegExp(`^${nama}: `) })
/** Tutup halaman kecil Masa, Tempat atau Rujukan. */
export const siap = (page: Page) => page.getByRole('button', { name: 'Siap' }).click()
export const scan = async (page: Page) => { await page.getByRole('button', { name: 'Tambah', exact: true }).click(); await page.getByRole('button', { name: 'Scan kad jemputan' }).click() }

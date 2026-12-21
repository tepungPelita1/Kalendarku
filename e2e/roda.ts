import { expect, type Page } from '@playwright/test'

/** Buka medan dan pusing setiap lajur ke nilai yang diminta, dengan menekan nilai itu. */
export const putar = async (page: Page, medan: string, nilai: Record<string, string>) => {
  await page.getByRole('button', { name: new RegExp(`^${medan}: `) }).click()
  for (const [lajur, n] of Object.entries(nilai)) {
    const l = page.getByRole('spinbutton', { name: lajur, exact: true })
    await l.evaluate((e, n) => { const i = [...e.children].findIndex((x) => x.textContent === n); if (i < 0) throw new Error('tiada ' + n); e.scrollTop = i * 44 }, n)
    await expect(l).toHaveAttribute('aria-valuetext', n)
  }
  await page.getByRole('button', { name: 'Siap' }).click()
}
export const medan = (page: Page, nama: string) => page.getByRole('button', { name: new RegExp(`^${nama}: `) })

// №10: delete a draft: select row, click Удалить, report dialog, confirm (OK/Да/Удалить), check list + sanity of lists. node ... <name> [confirm]
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const [name, confirm] = process.argv.slice(2);
const { ctx, page, shot } = await open('pr-kp-admin');
await page.goto(BASE + 'loan-programs?pagination_firstResult=0&pagination_maxResults=100', { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(3000);
await page.locator('vaadin-grid-cell-content').filter({ hasText: name }).first().click(); await page.waitForTimeout(2500);
await page.locator('#removeButton').click(); await page.waitForTimeout(2000);
await shot('10-dialog');
console.log('DLG text', await page.evaluate(() => [...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay,vaadin-dialog')].map(e => (e.innerText || '').replace(/\n+/g, ' / ')).join(' || ')));
console.log('DLG btns', await page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b => b.offsetParent && /^(OK|Да|Нет|Отмена|Удалить|Подтвердить)$/.test((b.innerText || '').trim())).map(b => b.innerText.trim())));
if (confirm) {
  const ta = page.locator('vaadin-text-area textarea:visible').last();
  if (await ta.count()) { await ta.fill('Приёмка КП: удаление черновика (№10)'); await page.waitForTimeout(300); }
  await page.locator('vaadin-button').filter({ hasText: /^\s*(OK|Да|Подтвердить)\s*$/ }).last().click(); await page.waitForTimeout(3000);
  console.log('NOTES', JSON.stringify(await notes(page)));
  await shot('10-after');
  const all = await cells(page);
  console.log('still in list:', all.filter(c => c.includes(name)).length);
  for (const r of ['loan-programs', 'loan-applications']) {
    await page.goto(BASE + r, { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(3000);
    console.log('SANITY', r, page.url(), 'cells', (await cells(page)).length, JSON.stringify(await notes(page)));
    await shot('10-sanity-' + r);
  }
}
await ctx.close();

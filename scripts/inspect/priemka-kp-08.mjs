// №8: new program -> gov decision picker as pr-kp-admin: page through all pages, collect statuses; list dialog buttons and filter fields
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const { ctx, page, shot } = await open('pr-kp-admin');
await page.goto(BASE + 'loan-programs/new', { waitUntil: 'networkidle' }); await page.waitForTimeout(3500);
await page.locator('vaadin-form-item').nth(1).locator('jmix-value-picker-button').first().click(); await page.waitForTimeout(2500);
console.log('DIALOG btns/fields', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-dialog-overlay vaadin-button, vaadin-dialog-overlay vaadin-text-field, vaadin-dialog-overlay vaadin-select, vaadin-dialog-overlay vaadin-combo-box')].map(b => (b.innerText || b.label || b.id || b.getAttribute('title') || '?').trim().slice(0, 30)))));
console.log('DIALOG head', JSON.stringify((await cells(page)).slice(0, 8)));
const seen = {}; let total = 0;
for (let p = 0; p < 6; p++) {
  const c = await cells(page);
  for (let i = 0; i < c.length; i++) if (/^(Черновик|На рассмотрении|На доработке|Действует|Закрыт[а-я]*|Отклонён|Отклонен[а-я]*)$/.test(c[i])) { seen[c[i]] = (seen[c[i]] || 0) + 1; total++; }
  // virtual rows: scroll the grid to load all rows of this page
  await page.evaluate(() => { const g = [...document.querySelectorAll('vaadin-grid')].filter(e => e.offsetParent).pop(); g && g.scrollToIndex(40); });
  await page.waitForTimeout(500);
  const c2 = await cells(page);
  for (let i = 0; i < c2.length; i++) if (/^(Черновик|На рассмотрении|На доработке|Закрыт[а-я]*|Отклонён|Отклонен[а-я]*)$/.test(c2[i])) { seen[c2[i]] = (seen[c2[i]] || 0) + 1; }
  const next = page.locator('vaadin-dialog-overlay vaadin-button.next, vaadin-button.next').last();
  if (!(await next.count()) || (await next.getAttribute('disabled')) !== null) break;
  await next.click(); await page.waitForTimeout(1500);
}
console.log('STATUSES seen (approx)', JSON.stringify(seen), 'pager text', await page.evaluate(() => [...document.querySelectorAll('vaadin-dialog-overlay *')].filter(e => /строк/.test(e.innerText || '') && e.children.length === 0).map(e => e.innerText).join('|')));
await shot('08-picker');
await ctx.close();

// like act, but handles reason dialogs (vaadin-dialog). node ... <login> <nameText> <button> [reason] ; prints status + toolbar before/after
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const [login, name, button, reason] = process.argv.slice(2);
const tag = login + '-' + (button || 'view').replace(/\W+/g, '').slice(0, 12);
const { ctx, page, shot } = await open(login);
await page.goto(BASE + 'loan-programs?pagination_firstResult=0&pagination_maxResults=100', { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(3000);
const row = page.locator('vaadin-grid-cell-content').filter({ hasText: name }).first();
await row.click({ timeout: 10000 }); await page.waitForTimeout(1500);
const st = async () => { const a = await cells(page); const i = a.findIndex(c => c.includes(name)); return a.slice(i - 0, i + 10).filter(c => /^(Черновик|На рассмотрении|На доработке|Действует|Закрыта|Закрыт|Отклонена|Отклонён)$/.test(c)); };
console.log('STATUS before', JSON.stringify(await st()), 'TOOLBAR', (await toolbar(page)).filter(x => !x.startsWith('?')).join(' ; '));
if (button) {
  await page.getByRole('button', { name: button, exact: true }).first().click({ timeout: 8000 }); await page.waitForTimeout(2000);
  const ta = page.locator('vaadin-text-area textarea:visible').last();
  if (await ta.count()) { await ta.fill(reason || 'Приёмка КП: причина'); await page.waitForTimeout(400); await shot('act2-' + tag + '-dlg'); await page.locator('vaadin-button').filter({ hasText: /^\s*OK\s*$/ }).last().click(); await page.waitForTimeout(3000); }
  else { const c = page.locator('vaadin-confirm-dialog-overlay vaadin-button, vaadin-dialog-overlay vaadin-button').filter({ hasText: /^(OK|Да|Подтвердить)$/ }).first(); if (await c.count()) { console.log('confirm dialog'); await c.click(); await page.waitForTimeout(2500); } }
  console.log('NOTES', JSON.stringify(await notes(page)));
  await page.goto(BASE + 'loan-programs?pagination_firstResult=0&pagination_maxResults=100', { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(2500);
  await page.locator('vaadin-grid-cell-content').filter({ hasText: name }).first().click(); await page.waitForTimeout(1500);
  console.log('STATUS after', JSON.stringify(await st()), 'TOOLBAR', (await toolbar(page)).filter(x => !x.startsWith('?')).join(' ; '));
}
await shot('act2-' + tag);
await ctx.close();

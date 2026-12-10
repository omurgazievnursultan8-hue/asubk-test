// действие над программой с устоявшимся чтением кнопок. node ... <login> <name> [button|-] [reason|-] [edit|card|-]
import { open, BASE, cells, toolbar, notes, settledToolbar, selectRow, stdBtns } from './priemka-kp-lib.mjs';
const [login, name, button, reason, mode] = process.argv.slice(2);
const tag = login + '-' + (button && button !== '-' ? button.replace(/\W+/g, '').slice(0, 10) : 'view') + '-' + (mode || 'x');
const { ctx, page, shot } = await open(login);
const status = async () => { const a = await cells(page); const i = a.findIndex(c => c.includes(name)); return a.slice(i, i + 10).filter(c => /^(Черновик|На рассмотрении|На доработке|Действует|Закрыта|Закрыт|Отклонена|Отклонён)$/.test(c)).join(); };
const read = async (label) => { const s = await settledToolbar(page); console.log(label, 'STATUS', await status(), '| SETTLED', JSON.stringify(s), '| STD', await stdBtns(page)); };
await selectRow(page, name); await read('BEFORE');
if (button && button !== '-') {
  await page.getByRole('button', { name: button, exact: true }).first().click({ timeout: 8000 }); await page.waitForTimeout(2000);
  const ta = page.locator('vaadin-text-area textarea:visible').last();
  if (await ta.count()) { await ta.fill(reason && reason !== '-' ? reason : 'Приёмка КП: причина'); await page.waitForTimeout(400); await shot('3-08-' + tag + '-dlg'); await page.locator('vaadin-button').filter({ hasText: /^\s*OK\s*$/ }).last().click(); await page.waitForTimeout(3000); }
  else { const c = page.locator('vaadin-confirm-dialog-overlay vaadin-button, vaadin-dialog-overlay vaadin-button').filter({ hasText: /^(OK|Да|Подтвердить)$/ }).first(); if (await c.count()) { console.log('confirm dialog'); await c.click(); await page.waitForTimeout(2500); } }
  console.log('NOTES', JSON.stringify(await notes(page)));
  await selectRow(page, name); await read('AFTER');
}
if (mode === 'edit' || mode === 'card') {
  const sel = mode === 'edit' ? '#editButton' : '#readButton';
  await page.locator(sel).click({ timeout: 5000 }).catch(e => console.log('open fail', mode));
  await page.waitForTimeout(4000);
  console.log('OPENED URL', page.url(), 'CARD BTN', (await toolbar(page)).filter(x => !x.startsWith('?')).join(' ; '));
  const ed = await page.evaluate(() => { const f = [...document.querySelectorAll('vaadin-text-field,vaadin-text-area')].filter(e => e.offsetParent); return f.map(e => (e.label || '') + (e.readonly ? '(ro)' : '(rw)') + (e.disabled ? '(dis)' : '')).slice(0, 4); });
  console.log('FIELDS', JSON.stringify(ed));
  console.log('TABS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-tab')].map(t => t.innerText.trim().replace(/\n/g, ' ')))));
  await shot('3-08-' + tag + '-opened');
}
await shot('3-08-' + tag);
await ctx.close();

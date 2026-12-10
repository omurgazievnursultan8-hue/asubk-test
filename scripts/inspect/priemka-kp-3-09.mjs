// №6: администратор видит замечание, правит поле, сохраняет, отправляет повторно. node ... <name> <needle>
import { open, BASE, cells, toolbar, notes, settledToolbar, selectRow, stdBtns } from './priemka-kp-lib.mjs';
const [name, needle] = process.argv.slice(2);
const { ctx, page, shot } = await open('pr-kp-admin');
await selectRow(page, name);
const s = await settledToolbar(page); console.log('LIST SETTLED', JSON.stringify(s), await stdBtns(page));
const lc = await cells(page); const i = lc.findIndex(c => c.includes(name));
console.log('ROW', JSON.stringify(lc.slice(i, i + 10)), '| remark in list:', lc.some(c => c.includes(needle)));
console.log('LIST HEADERS', JSON.stringify(lc.slice(0, 12)));
await shot('3-09-list');
const sel = (await page.evaluate(() => !!document.getElementById('editButton')?.offsetParent)) ? '#editButton' : 'vaadin-button:has-text("Просмотр")';
await page.locator(sel).click(); await page.waitForTimeout(4500);
console.log('OPENED', sel, page.url());
const body = async () => (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
let found = (await body()).includes(needle); console.log('remark on tab1 text:', found);
const vals = await page.evaluate((n) => [...document.querySelectorAll('vaadin-text-area,vaadin-text-field')].filter(e => e.offsetParent).filter(e => (e.value || '').includes(n)).map(e => e.label + '=' + e.value), needle);
console.log('remark in fields', JSON.stringify(vals));
const tabs = await page.evaluate(() => [...document.querySelectorAll('vaadin-tab')].map(t => t.innerText.trim()));
console.log('TABS', JSON.stringify(tabs)); console.log('CARD BTN', (await toolbar(page)).filter(x => !x.startsWith('?')).join(' ; '));
await shot('3-09-card');
// правка поля
const ta = page.locator('vaadin-form-item').nth(2).locator('textarea');
const ro = await page.evaluate(() => { const t = document.querySelectorAll('vaadin-form-item')[2]?.querySelector('vaadin-text-area'); return t ? { ro: t.readonly, dis: t.disabled } : null; });
console.log('краткое описание', JSON.stringify(ro));
if (ro && !ro.ro && !ro.dis) {
  await ta.fill('Приёмка КП: программа для приёмки (исправлено после доработки)'); await page.waitForTimeout(500);
  await page.locator('vaadin-button').filter({ hasText: /^\s*Сохранить\s*$/ }).last().click(); await page.waitForTimeout(3000);
  console.log('SAVE', JSON.stringify(await notes(page)));
  await page.locator('vaadin-button').filter({ hasText: /^\s*Отмена\s*$/ }).last().click().catch(() => {}); await page.waitForTimeout(1500);
}
await selectRow(page, name);
const s2 = await settledToolbar(page); console.log('LIST2 SETTLED', JSON.stringify(s2));
await page.getByRole('button', { name: 'Отправить повторно', exact: true }).first().click({ timeout: 6000 }).catch(() => console.log('resend btn missing'));
await page.waitForTimeout(3000); console.log('NOTES', JSON.stringify(await notes(page)));
await selectRow(page, name);
const lc2 = await cells(page); const j = lc2.findIndex(c => c.includes(name)); console.log('STATUS after', JSON.stringify(lc2.slice(j, j + 10)));
await shot('3-09-after');
await ctx.close();

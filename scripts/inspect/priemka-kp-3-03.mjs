// обзор вкладок в режиме правки программы <id>: снимки + список виджетов. node ... <id> <tab0>...
import { open, BASE, cells, notes } from './priemka-kp-lib.mjs';
const [id, ...tabs] = process.argv.slice(2);
const { ctx, page, shot } = await open('pr-kp-admin');
await page.goto(BASE + 'loan-programs/' + id, { waitUntil: 'networkidle' }); await page.waitForTimeout(3000);
await page.getByRole('button', { name: 'Изменить', exact: true }).click().catch(() => {}); await page.waitForTimeout(2500);
for (const t of tabs) {
  await page.locator('vaadin-tab').nth(+t).click(); await page.waitForTimeout(1500);
  const w = await page.evaluate(() => [...document.querySelectorAll('vaadin-checkbox,vaadin-select,vaadin-combo-box,jmix-combo-box-picker,vaadin-multi-select-combo-box,vaadin-big-decimal-field,vaadin-integer-field,vaadin-text-field,jmix-value-picker,vaadin-radio-group')].filter(e => e.offsetParent && !e.closest('vaadin-grid')).map(e => e.localName + '#' + e.id + ' [' + (e.label || e.getAttribute('aria-label') || '') + '] ' + (e.checked !== undefined ? 'checked=' + e.checked : 'v=' + (e.value ?? ''))));
  console.log('--- TAB', t, JSON.stringify(w, null, 0));
  console.log('TEXT', (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(380, 1700));
  await shot('3-03-tab' + t);
}
await ctx.close();

// explore tabs 3..8 in edit mode of program <id> as pr-kp-admin: dump widgets + screenshots
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const id = process.argv[2] || '47';
const { ctx, page, shot } = await open('pr-kp-admin');
await page.goto(BASE + 'loan-programs/' + id, { waitUntil: 'networkidle' }); await page.waitForTimeout(3500);
for (const t of [2, 3, 4, 5, 7]) {
  await page.locator('vaadin-tab').nth(t).click(); await page.waitForTimeout(1500);
  console.log('--- TAB', t + 1, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-tab')].filter(e => e.hasAttribute('selected')).map(e => e.innerText.trim().replace(/\n/g, ' ')))));
  console.log(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-select,vaadin-combo-box,jmix-combo-box-picker,vaadin-multi-select-combo-box,vaadin-big-decimal-field,vaadin-integer-field,vaadin-text-field,vaadin-checkbox,vaadin-radio-group,jmix-value-picker,vaadin-date-picker,vaadin-text-area')].filter(e => e.offsetParent && !e.closest('vaadin-grid')).map(e => e.localName.replace('vaadin-', '') + '|' + (e.label || e.innerText.split('\n')[0] || '').slice(0, 45) + '|' + (e.value ?? e.checked ?? '') + (e.required ? '|REQ' : '') + (e.invalid ? '|INV' : '')))));
  await shot('04-tab' + (t + 1));
}
await ctx.close();

// open a resource role by code and dump its policy tables. node ... <code>
import { open, BASE, cells, notes } from './priemka-kp-lib.mjs';
const code = process.argv[2];
const { ctx, page, shot } = await open('admin');
await page.goto(BASE + 'sec/resource-role-models', { waitUntil: 'networkidle' }); await page.waitForTimeout(3000);
await page.getByText('Фильтр', { exact: true }).last().click().catch(() => {}); await page.waitForTimeout(600);
const f = page.getByRole('textbox', { name: 'Код', exact: true }); await f.click(); await f.pressSequentially(code, { delay: 30 }); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
await page.locator('vaadin-grid-cell-content').filter({ hasText: new RegExp('^\\s*' + code + '\\s*$') }).first().dblclick(); await page.waitForTimeout(3500);
console.log(page.url());
await shot('roleview-' + code);
const tabs = await page.evaluate(() => [...document.querySelectorAll('vaadin-tab')].map(t => t.innerText.trim()));
console.log('TABS', JSON.stringify(tabs));
console.log('CELLS', JSON.stringify((await cells(page)).slice(0, 200)));
await ctx.close();

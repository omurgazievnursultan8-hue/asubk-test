// state of a program: list row + toolbar for selected row, then (optional) card dump. node ... <login> <nameText> [card]
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const [login, name, card] = process.argv.slice(2);
const { ctx, page, shot } = await open(login);
await page.goto(BASE + 'loan-programs?pagination_firstResult=0&pagination_maxResults=100', { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(3000);
const row = page.locator('vaadin-grid-cell-content').filter({ hasText: name }).first();
console.log('rows', await page.locator('vaadin-grid-cell-content').filter({ hasText: name }).count());
await row.click({ timeout: 10000 }); await page.waitForTimeout(1200);
const all = await cells(page);
const i = all.findIndex(c => c.includes(name));
console.log('ROW', JSON.stringify(all.slice(Math.max(0, i - 2), i + 8)));
console.log('TOOLBAR', (await toolbar(page)).join(' ; '));
await shot('state-' + login + '-' + name.replace(/\W+/g, '').slice(0, 12));
if (card) {
  await row.dblclick(); await page.waitForTimeout(3500);
  console.log('URL', page.url());
  console.log('CARD btns', (await toolbar(page)).join(' ; '));
  console.log('TABS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-tab')].map(t => t.innerText.trim().replace(/\n/g, ' ')))));
  await shot('card-' + login + '-' + name.replace(/\W+/g, '').slice(0, 12));
}
await ctx.close();

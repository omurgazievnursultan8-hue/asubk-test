// №14: find "История" for program <name>: list cog menu + card tabs/buttons. node ... <login> <name>
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const [login, name] = process.argv.slice(2);
const { ctx, page, shot } = await open(login);
await page.goto(BASE + 'loan-programs?pagination_firstResult=0&pagination_maxResults=100', { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(3000);
await page.locator('vaadin-grid-cell-content').filter({ hasText: name }).first().click(); await page.waitForTimeout(2500);
await page.locator('vaadin-menu-bar-button').last().click().catch(() => {}); await page.waitForTimeout(1200);
console.log('MENU', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-menu-bar-item, vaadin-context-menu-item')].filter(e => e.offsetParent).map(e => e.innerText.trim()))));
await shot('14-menu');
const m = page.locator('vaadin-context-menu-item, vaadin-menu-bar-item').filter({ hasText: /История|Хронолог/ }).first();
if (await m.count()) { await m.click(); await page.waitForTimeout(2500); console.log('HISTORY dlg', JSON.stringify((await cells(page)).slice(0, 80))); await shot('14-history'); }
await ctx.close();

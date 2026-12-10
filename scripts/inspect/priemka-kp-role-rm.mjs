// remove one role from a user (admin session). node ... <login> <roleCode>
import { open, BASE, cells, notes } from './priemka-kp-lib.mjs';
const [login, code] = process.argv.slice(2);
const { ctx, page, shot } = await open('admin');
await page.goto(BASE + 'sec/role-assignment/' + login, { waitUntil: 'networkidle' }); await page.waitForTimeout(3000);
console.log('BEFORE', JSON.stringify((await cells(page)).slice(0, 40)));
const c = page.locator('vaadin-grid-cell-content').filter({ hasText: new RegExp('^\\s*' + code.replace(/\./g, '\\.') + '\\s*$') }).first();
console.log('found', await c.count());
const y = (await c.boundingBox()).y + 10;
await page.mouse.click(326, y); await page.waitForTimeout(600);
await page.getByRole('button', { name: 'Удалить' }).first().click(); await page.waitForTimeout(1500);
const dlg = await page.evaluate(() => [...document.querySelectorAll('vaadin-confirm-dialog-overlay, vaadin-dialog-overlay')].map(e => e.innerText.replace(/\n+/g, ' / ')));
console.log('DLG', JSON.stringify(dlg));
if (dlg.length) { await page.locator('vaadin-confirm-dialog-overlay vaadin-button, vaadin-dialog-overlay vaadin-button').filter({ hasText: /^(Да|OK|Удалить|Подтвердить)$/ }).first().click().catch(() => console.log('confirm fail')); await page.waitForTimeout(1500); }
console.log('AFTER', JSON.stringify((await cells(page)).slice(0, 40)));
await shot('role-rm-' + login);
await page.getByRole('button', { name: 'OK', exact: true }).first().click(); await page.waitForTimeout(3000);
console.log('saved', page.url(), JSON.stringify(await notes(page)));
await ctx.close();

// №11/№14: где причина и «История». node ... <login> <name> <id> <needle>
import { open, BASE, cells, toolbar, notes, selectRow } from './priemka-kp-lib.mjs';
const [login, name, id, needle] = process.argv.slice(2);
const { ctx, page, shot } = await open(login);
await selectRow(page, name); await page.waitForTimeout(3000);
const lc = await cells(page);
console.log('LIST: needle in cells:', lc.some(c => c.includes(needle)), '| headers', JSON.stringify(lc.slice(0, 9)));
console.log('LIST buttons', (await toolbar(page)).filter(x => !x.startsWith('?')).join(' ; '));
// правый клик
const row = page.locator('vaadin-grid-cell-content').filter({ hasText: name }).first();
await row.click({ button: 'right' }); await page.waitForTimeout(1200);
console.log('RIGHT-CLICK menu', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-context-menu-item,vaadin-menu-bar-item,vaadin-menu-bar-button,[role=menuitem]')].filter(e => e.offsetParent).map(e => e.innerText.trim()))));
await shot('3-11-rightclick'); await page.keyboard.press('Escape');
// кнопки панели: «Таблица»/«Карточки»/«…»
for (const b of await page.locator('vaadin-menu-bar-button').all()) { await b.click().catch(() => {}); await page.waitForTimeout(700); console.log('MENUBAR btn', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-menu-bar-item,vaadin-context-menu-item')].filter(e => e.offsetParent).map(e => e.innerText.trim())))); await page.keyboard.press('Escape'); }
console.log('ALL BUTTON TITLES', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b => b.offsetParent).map(b => (b.innerText || b.title || b.getAttribute('aria-label') || b.id).trim()).filter(Boolean))));
await shot('3-11-list');
// карточка: все вкладки
await page.goto(BASE + 'loan-programs/' + id + '?mode=readonly', { waitUntil: 'networkidle' }); await page.waitForTimeout(5000);
const tabs = await page.evaluate(() => [...document.querySelectorAll('vaadin-tab')].map(t => t.innerText.trim()));
console.log('CARD TABS', JSON.stringify(tabs));
let hit = [];
for (let t = 0; t < tabs.length; t++) {
  await page.locator('vaadin-tab').nth(t).click({ force: true }); await page.waitForTimeout(1800);
  const txt = (await page.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('input,textarea')].map(i => i.value).join(' '))).replace(/\s+/g, ' ');
  if (txt.includes(needle)) hit.push(tabs[t]);
  if (/Истор/.test(txt.replace(tabs.join(' '), ''))) hit.push('history-word@' + tabs[t]);
}
console.log('NEEDLE/HISTORY found on tabs:', JSON.stringify(hit));
console.log('CARD BUTTONS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b => b.offsetParent).map(b => (b.innerText || b.title || b.id).trim()))));
// уведомления
await page.locator('vaadin-button[aria-label*="ведомл"], #notificationsButton, vaadin-button:has-text("Уведомления")').first().click().catch(() => {}); await page.waitForTimeout(2000);
console.log('NOTIF text has needle:', (await page.evaluate(() => document.body.innerText)).includes(needle));
await shot('3-11-card');
await ctx.close();

// from list: select program, wait, print enabled std buttons, click #editButton / #removeButton (dry: removeButton only reports), print URL + editability. node ... <login> <name> [edit]
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const [login, name, act] = process.argv.slice(2);
const { ctx, page, shot } = await open(login);
await page.goto(BASE + 'loan-programs?pagination_firstResult=0&pagination_maxResults=100', { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(3000);
await page.locator('vaadin-grid-cell-content').filter({ hasText: name }).first().click(); await page.waitForTimeout(3500);
const std = () => page.evaluate(() => ['createButton', 'editButton', 'readButton', 'removeButton'].map(i => { const b = document.getElementById(i); return i + (b ? (b.offsetParent ? (b.hasAttribute('disabled') ? '[off]' : '[ON]') : '[hidden]') : '[none]'); }).join(' '));
console.log('STD', await std(), '| text:', (await toolbar(page)).filter(x => !x.startsWith('?')).join(' ; '));
if (act === 'edit') {
  await page.locator('#editButton').click(); await page.waitForTimeout(3000);
  console.log('URL', page.url(), 'NOTES', JSON.stringify(await notes(page)), 'card btns', (await toolbar(page)).join(' ; '));
}
await shot('edit2-' + login);
await ctx.close();

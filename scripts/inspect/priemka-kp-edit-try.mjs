// try to edit a non-draft program: open list -> select -> click Изменить; report URL, editable inputs. node ... <login> <id>
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const [login, id] = process.argv.slice(2);
const { ctx, page, shot } = await open(login);
await page.goto(BASE + 'loan-programs/' + id + '?mode=readonly', { waitUntil: 'networkidle' }); await page.waitForTimeout(3000);
await page.getByRole('button', { name: 'Изменить', exact: true }).first().click(); await page.waitForTimeout(3000);
console.log('URL', page.url(), 'NOTES', JSON.stringify(await notes(page)));
console.log('BTN', (await toolbar(page)).join(' ; '));
console.log('EDITABLE inputs', await page.evaluate(() => [...document.querySelectorAll('vaadin-text-field,vaadin-text-area')].filter(e => e.offsetParent && !e.readonly).length));
await shot('edit-try-' + login + '-' + id);
await ctx.close();

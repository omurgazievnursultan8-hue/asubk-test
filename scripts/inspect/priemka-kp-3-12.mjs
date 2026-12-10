// №10: удалить черновик с причиной. node ... <name> <reason>
import { open, BASE, cells, notes, settledToolbar, selectRow } from './priemka-kp-lib.mjs';
const [name, reason] = process.argv.slice(2);
const { ctx, page, shot } = await open('pr-kp-admin');
await selectRow(page, name); await settledToolbar(page);
await page.locator('#removeButton').click(); await page.waitForTimeout(2000);
await shot('3-12-dlg');
console.log('DIALOGS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(e => e.innerText.replace(/\s+/g, ' ')))));
const ta = page.locator('vaadin-text-area textarea:visible, vaadin-text-field input:visible').last();
if (await ta.count()) { await ta.fill(reason); await page.waitForTimeout(400); }
await shot('3-12-dlg-filled');
await page.getByRole('button', { name: 'Да', exact: true }).last().click().catch(e => console.log('confirm fail')); await page.waitForTimeout(3000);
console.log('NOTES', JSON.stringify(await notes(page)));
await selectRow(page, name).catch(() => console.log('row gone (selectRow failed)'));
const c = await cells(page); console.log('STILL IN LIST:', c.some(x => x.includes(name)));
await page.goto(BASE + 'loan-programs', { waitUntil: 'networkidle' }); await page.waitForTimeout(2500); console.log('programs list ok', (await cells(page)).length);
await page.goto(BASE + 'loan-applications', { waitUntil: 'networkidle' }); await page.waitForTimeout(2500); console.log('applications list ok', (await cells(page)).length);
await ctx.close();

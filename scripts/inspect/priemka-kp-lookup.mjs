// does the gov-decision lookup open for a given login? node ... <login>
import { open, BASE, cells, notes } from './priemka-kp-lib.mjs';
const login = process.argv[2];
const { ctx, page, shot } = await open(login);
await page.goto(BASE+'loan-programs/new',{waitUntil:'networkidle'}); await page.waitForTimeout(3500);
await page.locator('vaadin-form-item').nth(1).locator('jmix-value-picker-button').first().click(); await page.waitForTimeout(3000);
console.log(login, 'NOTES', JSON.stringify(await notes(page)), 'DIALOG', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay')].map(e=>e.innerText.slice(0,200).replace(/\n+/g,' / ')))));
console.log('GRID', JSON.stringify((await cells(page)).slice(0,40)));
await shot('lookup-'+login);
await ctx.close();

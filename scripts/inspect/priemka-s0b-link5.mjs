import { open, BASE, cells, buttons, fields, main } from './priemka-s0b-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'org-structure-mgmt',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
await page.getByRole('button',{name:'Назначить'}).first().click(); await page.waitForTimeout(2500);
await page.screenshot({path:'.auth/priemka/step0/b/assign-dlg.png'});
console.log('F',await fields(page)); console.log('B',await buttons(page));
console.log(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay, vaadin-confirm-dialog-overlay')].map(o=>o.innerText).join('\n---\n')));
await ctx.close();

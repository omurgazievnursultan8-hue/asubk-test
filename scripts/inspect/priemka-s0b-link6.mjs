import { open, BASE, cells, buttons, fields, main } from './priemka-s0b-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'employees/new',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
await page.screenshot({path:'.auth/priemka/step0/b/empnew.png'});
await page.goto(BASE+'users',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
await page.locator('vaadin-grid-cell-content').filter({hasText:/^ernis$/}).first().dblclick(); await page.waitForTimeout(3000);
await page.screenshot({path:'.auth/priemka/step0/b/user-ernis.png',fullPage:true});
console.log(page.url(), await fields(page));
await ctx.close();

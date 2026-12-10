import { open, BASE, cells } from './priemka-v-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'datatl/entity-inspector',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
await page.locator('vaadin-combo-box').first().locator('input').fill('User'); await page.waitForTimeout(1500);
await page.locator('vaadin-combo-box-item').filter({hasText:/^User \(User\)/}).first().click(); await page.waitForTimeout(2500);
console.log('size',await page.evaluate(()=>document.querySelector('vaadin-grid').size));
console.log((await cells(page)).slice(0,40).join(' | '));
await page.screenshot({path:'.auth/priemka/arhiv/dbg.png'});
await ctx.close();

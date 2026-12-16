import { open, BASE, cells, buttons, fields, main } from './priemka-s0b-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'users',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
console.log((await cells(page)).join(' | ').slice(0,3500));
console.log('B',await buttons(page));
await ctx.close();

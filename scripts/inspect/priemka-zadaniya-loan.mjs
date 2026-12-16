import { open, BASE, cells, buttons } from './priemka-v-lib.mjs';
const {ctx,page}=await open('pr-kurator');
await page.goto(BASE+'loans',{waitUntil:'networkidle'});await page.waitForTimeout(3500);
console.log((await cells(page)).slice(0,60).join(' | '));
const c=page.locator('vaadin-grid-cell-content',{hasText:/^40$/}).first();
console.log(await c.count());
await c.dblclick().catch(()=>{});await page.waitForTimeout(3000);
console.log(page.url());
await ctx.close();

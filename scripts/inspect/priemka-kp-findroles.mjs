import { open, BASE, cells } from './priemka-kp-lib.mjs';
const { ctx, page, shot } = await open('admin');
await page.goto(BASE+'sec/resourcerolemodels',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
await shot('roles-list');
console.log(page.url());
const all=new Set();
for (let i=0;i<40;i++){ (await cells(page)).forEach(c=>all.add(c)); await page.evaluate((k)=>{const g=document.querySelector('vaadin-grid'); g.scrollToIndex(k*10);}, i); await page.waitForTimeout(300);}
console.log([...all].filter(c=>/asubk|admin|full/i.test(c)).join('\n'));
await ctx.close();

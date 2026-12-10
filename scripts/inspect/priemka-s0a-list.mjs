import {open,BASE} from './priemka-s0a-lib.mjs';
const route = process.argv[2] || 'sec/resource-role-models';
const {ctx,page}=await open();
console.log(page.url());
await page.goto(BASE+route,{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
const seen=new Map();
for(let i=0;i<80;i++){
  const rows=await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean));
  rows.forEach(r=>seen.set(r,1)); 
  await page.evaluate(k=>document.querySelector('vaadin-grid').scrollToIndex(k),i*6); await page.waitForTimeout(200);
}
console.log([...seen.keys()].join('\n'));
await ctx.close();

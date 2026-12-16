import { open, BASE } from './priemka-s0b-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'sec/resource-role-models',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
const seen = new Map();
for (let i=0;i<400;i+=8) {
  await page.evaluate(k=>{const g=document.querySelector('vaadin-grid'); g.scrollToIndex(k)}, i); await page.waitForTimeout(350);
  const rows = await page.evaluate(()=>{const g=document.querySelector('vaadin-grid'); const cs=[...g.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')); const out=[]; for(let j=5;j+4<cs.length;j+=5) out.push(cs[j]+' ~ '+cs[j+1]+' ~ '+cs[j+2]); return out;});
  let added=0; for (const r of rows) if (r && !seen.has(r)) { seen.set(r,1); added++; }
  if (i>40 && added===0 && rows.length) { /* maybe end */ }
}
console.log([...seen.keys()].join('\n'));
await ctx.close();

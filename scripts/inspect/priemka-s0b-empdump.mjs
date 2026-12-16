import { open, BASE } from './priemka-s0b-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'employee-info',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
const seen = new Map();
for (let i=0;i<130;i+=5){
  await page.evaluate(k=>document.querySelector('vaadin-grid').scrollToIndex(k),i); await page.waitForTimeout(350);
  const rows = await page.evaluate(()=>{const cs=[...document.querySelector('vaadin-grid').querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')); const out=[]; for(let j=9;j+8<cs.length;j+=9) out.push(cs.slice(j,j+9).join(' ~ ')); return out;});
  rows.forEach(r=>seen.set(r,1));
}
console.log([...seen.keys()].join('\n'));
await ctx.close();

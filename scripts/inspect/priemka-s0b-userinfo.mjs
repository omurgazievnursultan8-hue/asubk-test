import { open, BASE } from './priemka-s0b-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'users',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
const out=new Map(); await page.locator('vaadin-grid-sorter').first().click(); await page.waitForTimeout(1200); await page.locator('vaadin-grid-sorter').first().click(); await page.waitForTimeout(2500);
for (let i=0;i<260;i+=6){ await page.evaluate(k=>document.querySelector('vaadin-grid').scrollToIndex(k),i); await page.waitForTimeout(300);
 const rows = await page.evaluate(()=>{const cs=[...document.querySelector('vaadin-grid').querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')); const o=[]; for(let j=9;j+8<cs.length;j+=9) o.push(cs.slice(j,j+9)); return o;});
 rows.forEach(r=>{ if(/^pr-/.test(r[0])) out.set(r[0],r); }); }
for (const [k,r] of [...out].sort()) console.log(k,'|',r[3],'|',r[4]);
await ctx.close();

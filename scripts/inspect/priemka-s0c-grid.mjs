// Read-only: dump grid rows for given routes. Usage: node ... route [route...]; env MAXR
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const ctx = await chromium.launchPersistentContext('.auth/profile-priemka-c', { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080}});
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto(BASE,{waitUntil:'networkidle',timeout:60000});
if (page.url().includes('/login')) { await page.fill('input[name=username]','admin'); await page.fill('input[name=password]','admin'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); }
for (const r of process.argv.slice(2)) {
  await page.goto(BASE+r,{waitUntil:'networkidle',timeout:60000}).catch(()=>{});
  await page.waitForTimeout(3500);
  for (const pass of [0,1]) {
  if (pass) { await page.evaluate(()=>{const g=document.querySelector('vaadin-grid'); if(g) g.scrollToIndex(g.size||9999);}); await page.waitForTimeout(1500); console.log('--- scrolled end'); }
  const o = await page.evaluate((MAXR)=>{
    const grids=[...document.querySelectorAll('vaadin-grid,vaadin-grid-pro')];
    return grids.map(g=>{
      const trs=[...g.shadowRoot.querySelectorAll('tbody tr')].filter(t=>t.offsetParent!==null||true);
      const rows=trs.map(tr=>({y:tr.getBoundingClientRect().top,t:[...tr.querySelectorAll('td')].map(td=>{const sl=td.querySelector('slot');const nm=sl&&sl.name;const c=nm&&g.querySelector('vaadin-grid-cell-content[slot="'+nm+'"]');return c?(c.innerText||'').trim().replace(/\s+/g,' ').slice(0,45):'';}).join(' | ')})).sort((a,b)=>a.y-b.y).map(r=>r.t);
      const n=0;
      return {n,size:g.size??g._flatSize,rows:rows.slice(0,MAXR)};
    });
  }, +(process.env.MAXR||40));
  console.log('=====',r);
  o.forEach((g,i)=>{console.log('GRID',i,'cols',g.n,'size',g.size);g.rows.forEach(x=>console.log('  ',x));});
  }
}
await ctx.close();

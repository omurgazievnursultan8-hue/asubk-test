import {open,go,dump,shot} from './priemka-a2-lib.mjs';
const {ctx,page}=await open('pr-inspektor');
await go(page,'classification/showcase');
if(process.env.EXPL) { await page.getByRole('button',{name:/Пояснения/}).click(); await page.waitForTimeout(2000); }
const grid=page.locator('vaadin-grid').first();
const all=new Map();
for(let i=0;i<60;i+=5){
  await grid.evaluate((g,k)=>g.scrollToIndex(k),i); await page.waitForTimeout(400);
  const rows=await grid.evaluate((g,ex)=>[...g.shadowRoot.querySelectorAll('tbody tr')].map(tr=>[...tr.querySelectorAll('td')].map(td=>(td.querySelector('slot')?.assignedNodes()[0]?.innerText||'').trim().replace(/\s+/g,' ')).filter((x,j)=>j<2||ex).join(' | ')),!!process.env.EXPL);
  for(const r of rows) if(r) all.set(r.split(' | ')[0],r);
}
const want=(process.env.IDS||'').split(',');
for(const [k,v] of all) if(!want[0]||want.some(w=>k.startsWith(w+' '))) console.log(v.slice(0,700));
console.log('TOTAL',all.size);
await shot(page,'klassifikatsiya','1a-showcase');
await ctx.close();

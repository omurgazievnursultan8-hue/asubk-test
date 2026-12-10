import {open,go,dump,shot,combo} from './priemka-a2-lib.mjs';
const {ctx,page}=await open('pr-inspektor');
await go(page,'classification/showcase');
const opts=await page.evaluate(()=>{const c=[...document.querySelectorAll('vaadin-combo-box')].find(x=>x.label==='Состояние');c.opened=true;return 1;});
await page.waitForTimeout(800);
console.log('OPTS',await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(i=>i.textContent.trim())));
const items=page.locator('vaadin-combo-box-item');
const n=await items.count(); let idx=-1; const txts=await items.allTextContents();
idx=txts.findIndex(t=>/без данных/i.test(t)); console.log('idx',idx);
if(idx>=0){ await items.nth(idx).click(); await page.waitForTimeout(3000); }
await shot(page,'klassifikatsiya','2a-nodata');
const grid=page.locator('vaadin-grid').first();
const rows=await grid.evaluate(g=>[...g.shadowRoot.querySelectorAll('tbody tr')].map(tr=>[...tr.querySelectorAll('td')].map(td=>(td.querySelector('slot')?.assignedNodes()[0]?.innerText||'').trim().replace(/\s+/g,' ')).join(' | ')));
console.log(rows.slice(0,8).map(r=>r.slice(0,500)));
console.log((await page.evaluate(()=>document.body.innerText.match(/кредитов \d+ из \d+.{0,40}/)?.[0])));
await ctx.close();

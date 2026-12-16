// Read-only: dump resource role detail pages. Usage: node ... <code> [code...]
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const ctx = await chromium.launchPersistentContext('.auth/profile-priemka-b', { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:+(process.env.VH||1080)}});
const page = ctx.pages()[0] || await ctx.newPage();
for (const code of process.argv.slice(2)) {
  await page.goto(BASE+'sec/resource-role-models',{waitUntil:'networkidle'}); await page.waitForTimeout(2000);
  if (code==='LIST') { console.log(await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim()).filter(Boolean).join(' | ')));
    console.log(await page.evaluate(()=>[...document.querySelectorAll('a')].map(a=>a.getAttribute('href')).join(' '))); await page.screenshot({path:'.auth/priemka/step0/b/rolescan-list.png'}); continue; }
  const cell = page.locator('vaadin-grid-cell-content').filter({hasText:new RegExp('^\\s*'+code.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*$')}).first();
  for (let i=0;i<60;i++){ if (await cell.isVisible().catch(()=>false)) break; await page.evaluate(k=>{const g=document.querySelector('vaadin-grid'); g.scrollToIndex(k)}, i*4); await page.waitForTimeout(250); }
  await cell.click({timeout:8000}).catch(e=>console.log('sel fail',code)); await page.getByRole('button',{name:'Изменить'}).first().click({timeout:5000}).catch(e=>console.log('open fail',code));
  await page.waitForTimeout(3000);
  console.log('#####', code, page.url());
  const body = async () => (await page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / ')));
  let t = await body(); t = t.slice(t.indexOf('Группа политик')+15).replace(/ \/ OK \/ Отмена.*/,'');
  // compact: group/type/resource/action/effect, keep only entity-ish + specific + menu
  console.log('POLICIES:', t.slice(0, +(process.env.LEN||2500)));
  await page.getByText('Базовые роли',{exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(1500);
  let b = await body(); console.log('BASE-TAB:', b.slice(b.indexOf('Базовые роли')+12).replace(/ \/ OK \/ Отмена.*/,'').slice(0,600));
  await page.screenshot({path:`.auth/priemka/step0/b/rolescan-${code.replace(/\W/g,'_')}.png`});
}
await ctx.close();

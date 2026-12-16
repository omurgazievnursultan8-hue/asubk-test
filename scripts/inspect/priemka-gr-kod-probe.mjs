// Read-only probe: «Вид решения» reference + /gov-decisions codes. Usage: node ... <step>  steps: menu | picker | list
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const step = process.argv[2];
const ctx = await chromium.launchPersistentContext((process.env.U?'.auth/profile-'+process.env.U:'.auth/profile-priemka'), { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:+(process.env.VH||1080)} });
const page = ctx.pages()[0] || await ctx.newPage();
page.setDefaultTimeout(8000);
const shot = n => page.screenshot({ path:`.auth/priemka/gr-kod-${n}.png` });
const cells = () => page.evaluate(() => [...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean));
const go = async (route) => {
  await page.goto(BASE+route,{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
  if (new URL(page.url()).pathname.startsWith('/login')) { await page.fill('input[name=username]',process.env.U||'admin'); await page.fill('input[name=password]',process.env.U?'Priemka-2026':'admin'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); await page.goto(BASE+route,{waitUntil:'networkidle'}); await page.waitForTimeout(2500); }
};
if (step==='menu') {
  await go('');
  console.log('LINKS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')+'|'+a.innerText.trim()).filter(x=>/решен|вид|kind|decision/i.test(x)))));
}
if (step==='picker') {
  await go('gov-decisions');
  await page.getByRole('button',{name:'Создать'}).first().click(); await page.waitForTimeout(3500);
  console.log('URL form', page.url());
  await page.mouse.click(774,196); await page.waitForTimeout(2500); console.log('URL picker', page.url());
  await shot('picker'); console.log('PICKER', JSON.stringify(await cells()));
  console.log('BTN', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&(b.innerText||'').trim()).map(b=>b.innerText.trim()))));
  await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{}); await page.waitForTimeout(800);
  await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{}); await page.waitForTimeout(1000);
}
if (step==='ref') {
  // route passed as argv[3]
  await go(process.argv[3]); console.log('URL', page.url()); await shot('ref');
  console.log('CELLS', JSON.stringify(await cells()));
  console.log('BTN', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&(b.innerText||'').trim()).map(b=>b.innerText.trim()))));
}
if (step==='detail') {
  await go(process.argv[3]);
  await page.locator('vaadin-grid-cell-content').filter({hasNotText:/^\s*$/}).nth(Number(process.argv[4]||3)).dblclick(); await page.waitForTimeout(3000); console.log('URL', page.url()); await shot('detail');
  console.log('FIELDS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field,vaadin-text-area,vaadin-checkbox,vaadin-integer-field,vaadin-combo-box,vaadin-select,vaadin-date-picker,jmix-value-picker')].filter(e=>e.offsetParent).map(e=>(e.label||e.innerText)+'='+(e.value??e.checked)))));
}
if (step==='list') {
  await go('gov-decisions');
  // show hidden columns via settings
  await page.locator('vaadin-button[title], vaadin-menu-bar, vaadin-button').filter({has:page.locator('vaadin-icon')}).last().click().catch(()=>{});
  const out = new Map();
  for (let i=0;i<60;i+=3) { await page.evaluate((i)=>{ const g=[...document.querySelectorAll('vaadin-grid')].filter(e=>e.offsetParent).pop(); g&&g.scrollToIndex(i); },i); await page.waitForTimeout(400);
    const rows = await page.evaluate(()=>{ const g=[...document.querySelectorAll('vaadin-grid')].filter(e=>e.offsetParent).pop(); const trs=[...g.shadowRoot.querySelectorAll('tr')]; return trs.map(tr=>[...tr.querySelectorAll('td')].map(td=>{ const s=td.querySelector('slot'); const n=s&&s.assignedNodes()[0]; return (n?n.innerText:'').trim().replace(/\s+/g,' '); })).filter(r=>r.length&&r.some(Boolean)); });
    for (const r of rows) out.set(r.join('|'), r); }
  console.log('HEADERS', JSON.stringify((await cells()).slice(0,12)));
  console.log('N', out.size); for (const k of out.keys()) console.log('ROW', k);
  await shot('list');
}
await ctx.close();

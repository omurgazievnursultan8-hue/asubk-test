import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
const {ctx,page} = await open('pr-otch-vse');
await page.goto(BASE+'fo-reports',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
await page.locator('vaadin-button').filter({hasText:'ФО-01'}).first().click({force:true});
await page.waitForTimeout(3000);
await page.getByRole('button',{name:'Запустить'}).click(); await page.waitForTimeout(7000);
const t = await page.evaluate(()=>document.body.innerText);
console.log('has рабочий:', /рабочий/i.test(t), 'BTN', (await buttons(page)).join(' ; '));
const all = await page.evaluate(()=>[...document.querySelectorAll('*')].filter(e=>/рабоч/i.test(e.textContent||'')&&e.children.length===0).map(e=>e.localName+':'+e.textContent.trim().slice(0,60)));
console.log(all.join(' | '));
// scroll dialog content
await page.evaluate(()=>{const o=document.querySelector('vaadin-dialog-overlay'); const c=o&&(o.querySelector('[part=content]')||o); c.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+50) e.scrollTop=e.scrollHeight;});});
await page.waitForTimeout(1000);
await page.screenshot({path:'.auth/priemka/otchetnost/7-scrolled.png'});
// side menu
const nav = await page.evaluate(async()=>{const d=document.querySelector('vaadin-app-layout [slot=drawer]'); for(let k=0;k<4;k++){d.querySelectorAll('vaadin-side-nav-item').forEach(i=>i.expanded=true); await new Promise(r=>setTimeout(r,250));} return [...d.querySelectorAll('vaadin-side-nav-item')].map(i=>(i.getAttribute('path')||'')+' '+i.innerText.split('\n')[0]);});
console.log('NAV',nav.join(' ; '));
await ctx.close();

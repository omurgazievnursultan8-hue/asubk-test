// Link a pr-* user to an employee via Инспектор сущностей -> User -> Сотрудник. Usage: node ... <login> <employee name substring>
import { open, BASE, cells, buttons, fields } from './priemka-s0b-lib.mjs';
const [login, emp] = process.argv.slice(2);
const {ctx,page} = await open('admin');
await page.goto(BASE+'datatl/entity-inspector',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
await page.locator('vaadin-combo-box').first().locator('input').fill('User'); await page.waitForTimeout(1500);
await page.locator('vaadin-combo-box-item').filter({hasText:/^User \(User\)/}).first().click(); await page.waitForTimeout(2500);
await page.locator('vaadin-grid-sorter').first().click(); await page.waitForTimeout(1500); await page.locator('vaadin-grid-sorter').first().click(); await page.waitForTimeout(2500);
let cell;
for (let i=0;i<300;i+=6){ cell = page.locator('vaadin-grid-cell-content').filter({hasText:new RegExp('^'+login+'$')}).first(); if (await cell.isVisible().catch(()=>false)) break; await page.evaluate(k=>document.querySelector('vaadin-grid').scrollToIndex(k),i); await page.waitForTimeout(300); }
await cell.dblclick(); await page.waitForTimeout(3500);
await page.mouse.click(1851,253);
await page.waitForTimeout(2500);
await page.getByRole('button',{name:'Обновить'}).last().click().catch(()=>{}); await page.waitForTimeout(4000);
await page.screenshot({path:'.auth/priemka/step0/b/linkset1.png'});
if (emp==='DUMP'){ console.log(await page.evaluate(()=>{const gs=document.querySelectorAll('vaadin-grid'); const g=gs[gs.length-1]; return [...g.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).join(' | ').slice(0,20000)})); await ctx.close(); process.exit(0);}
console.log('B',await buttons(page));
const grids = page.locator('vaadin-grid'); const gi = (await grids.count())-1;
let row = page.locator('vaadin-grid').nth(gi).locator('vaadin-grid-cell-content').filter({hasText:new RegExp(emp)}).first();
for (let pg=0;pg<4;pg++){ for (let i=0;i<50;i+=5){ if (await row.isVisible().catch(()=>false)) break; await page.evaluate(([g,k])=>document.querySelectorAll('vaadin-grid')[g].scrollToIndex(k),[gi,i]); await page.waitForTimeout(250); } if (await row.isVisible().catch(()=>false)) break; await page.mouse.click(1054,469); await page.waitForTimeout(2500); }
const h = await row.elementHandle();
await h.evaluate(el=>{const td=el.assignedSlot.parentElement; const tr=td.parentElement; const first=tr.children[0].querySelector('slot').assignedNodes()[0]; (first.querySelector('vaadin-checkbox')||first).click();});
await page.waitForTimeout(800);
console.log('SELBTN off?',await page.getByRole('button',{name:'Выбрать'}).evaluate(e=>e.hasAttribute('disabled')));
await page.getByRole('button',{name:'Выбрать'}).click(); await page.waitForTimeout(1500);
await page.screenshot({path:'.auth/priemka/step0/b/linkset2.png'});
await page.getByRole('button',{name:'OK',exact:true}).last().click(); await page.waitForTimeout(3000);
console.log('SAVED', page.url(), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
await ctx.close();

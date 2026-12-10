import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
const role = process.argv[2]||'dashboard-all-viewer';
const prof = process.argv[3]||'Руководство';
const {ctx,page} = await open('pr-dash-adm');
await page.goto(BASE+'dashboard-role-layouts',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
async function choose(idx, text){
  const cb = page.locator('vaadin-combo-box').nth(idx);
  const inp = cb.locator('input'); await inp.click(); await inp.pressSequentially(text,{delay:60}); await page.waitForTimeout(4500);
  console.log('ALL',(await page.locator('vaadin-combo-box-item').allInnerTexts()).map(s=>s.trim()).filter(Boolean).join(' ; ')); const it = page.locator('vaadin-combo-box-item').filter({hasText:text}).first();
  console.log('items for',text,await page.locator('vaadin-combo-box-item').filter({hasText:text}).count());
  await it.click(); await page.waitForTimeout(2500);
}
await choose(0, role);
await choose(1, prof);
await page.screenshot({path:'.auth/priemka/dashbord/3-after-choose.png'});
console.log((await main(page)).slice(0,800));
await page.getByRole('button',{name:'Взять плитки из шаблона'}).click(); await page.waitForTimeout(2500);
console.log('AFTER TEMPLATE',(await main(page)).slice(0,1500));
await page.screenshot({path:'.auth/priemka/dashbord/3-after-template.png'});
const save = page.getByRole('button',{name:'Сохранить раскладку'});
console.log('save enabled', await save.isEnabled());
if (process.argv[4]==='save') { await save.click(); await page.waitForTimeout(3000); console.log('NOTIF',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText)))); await page.screenshot({path:'.auth/priemka/dashbord/3-saved.png'}); }
await ctx.close();

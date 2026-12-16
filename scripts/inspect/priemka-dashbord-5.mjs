import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
const role = process.argv[2], prof = process.argv[3], doSave = process.argv[4]==='save';
const {ctx,page} = await open('pr-dash-adm');
await page.goto(BASE+'dashboard-role-layouts',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
async function pickScroll(idx,text){
  const cb = page.locator('vaadin-combo-box').nth(idx);
  await cb.locator('input').click(); await page.waitForTimeout(2000);
  for (let k=0;k<50;k++){
    const m = page.locator('vaadin-combo-box-item').filter({hasText:text}).first();
    if (await m.count() && await m.isVisible()) { await m.click(); await page.waitForTimeout(2500); return true; }
    await page.evaluate(()=>{const s=document.querySelector('vaadin-combo-box-scroller'); if(s) s.scrollTop+=400;});
    await page.waitForTimeout(500);
  }
  return false;
}
console.log('role',await pickScroll(0,role));
console.log('profile',await pickScroll(1,prof));
console.log((await main(page)).slice(0,1200));
await page.getByRole('button',{name:'Взять плитки из шаблона'}).click(); await page.waitForTimeout(3000);
console.log('AFTER',(await main(page)).slice(0,2200));
await page.screenshot({path:'.auth/priemka/dashbord/5-template.png'});
const save = page.getByRole('button',{name:'Сохранить раскладку'});
console.log('save enabled', await save.isEnabled());
if (doSave && await save.isEnabled()) { await save.click(); await page.waitForTimeout(3500); console.log('NOTIF',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText)))); await page.screenshot({path:'.auth/priemka/dashbord/5-saved.png'}); }
await ctx.close();

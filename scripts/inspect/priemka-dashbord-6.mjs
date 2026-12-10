import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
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
console.log('role',await pickScroll(0,'statistics-full-read'));
await page.waitForTimeout(1500);
const t = await main(page); const i=t.indexOf('Профиль раскладки'); console.log(t.slice(i,i+300));
await page.getByRole('button',{name:'Проверить готовность'}).click(); await page.waitForTimeout(3000);
console.log('READY',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card, vaadin-dialog-overlay, vaadin-confirm-dialog-overlay')].map(e=>e.innerText))));
await page.screenshot({path:'.auth/priemka/dashbord/6-ready.png'});
await page.getByText('Журнал',{exact:true}).first().click(); await page.waitForTimeout(2500);
console.log('JOURNAL',(await main(page)).slice(0,1200));
await ctx.close();

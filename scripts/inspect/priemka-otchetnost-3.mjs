import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
const {ctx,page} = await open('pr-otch-vse');
const fo = process.argv[2]||'ФО-02';
await page.goto(BASE+'fo-reports',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
await page.locator('vaadin-button').filter({hasText:fo}).first().click({force:true});
await page.waitForTimeout(3000);
// list razrez options
const opts = await page.evaluate(async()=>{
  const cb=[...document.querySelectorAll('vaadin-combo-box')].find(e=>e.label==='Разрез 1*'||e.label==='Разрез 1');
  return cb? (cb.items||cb.filteredItems||[]).map(i=>JSON.stringify(i)).slice(0,60):'no cb';
});
console.log('RAZREZ1 items',opts);
const ob = await page.evaluate(()=>{const cb=[...document.querySelectorAll('vaadin-combo-box')].find(e=>/Область/.test(e.label)); return cb? (cb.items||cb.filteredItems||[]).map(i=>JSON.stringify(i)).slice(0,40):'no'});
console.log('OBLAST',ob);
await page.screenshot({path:'.auth/priemka/otchetnost/3-form.png'});
console.log('FIELDS',(await fields(page)).join(' | '));
await ctx.close();

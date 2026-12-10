import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
const {ctx,page}=await open('pr-arhivarius');
await page.goto(BASE+'archive-folders',{waitUntil:'networkidle'});await page.waitForTimeout(3500);
await page.locator('vaadin-button',{hasText:'Принять папку'}).first().click();await page.waitForTimeout(2500);
const dlg=page.locator('vaadin-dialog-overlay');
const combos=page.getByRole('combobox');
console.log('combos',await combos.count());
const names=await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay vaadin-combo-box, vaadin-dialog-overlay vaadin-text-field, vaadin-dialog-overlay vaadin-integer-field')].map(e=>e.localName+':'+e.label));
console.log(names);
const kind=page.getByRole('combobox',{name:'Вид папки'});
await kind.click();await page.waitForTimeout(1500);
console.log('KIND',await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(e=>e.innerText).filter(Boolean)));
await page.keyboard.press('Escape');
for(const l of ['Ярус','Подразделение','Сдал']){
  const c=page.getByRole('combobox',{name:l}).last();
  await c.click();await page.waitForTimeout(1500);
  console.log(l,await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(e=>e.innerText).filter(Boolean).slice(0,15)));
  await page.keyboard.press('Escape');
}
await page.screenshot({path:'.auth/priemka/arhiv/p3.png'});
await ctx.close();

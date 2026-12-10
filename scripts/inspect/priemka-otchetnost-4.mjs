import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
import fs from 'fs';
const {ctx,page} = await open('pr-otch-vse');
const fo = 'ФО-02';
await page.goto(BASE+'fo-reports',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
await page.locator('vaadin-button').filter({hasText:fo}).first().click({force:true});
await page.waitForTimeout(3000);
async function pick(label, text, clear){
  const cb = page.locator('vaadin-combo-box').filter({has:page.locator(`[slot=label]`,{hasText:label})}).first();
  const inp = cb.locator('input');
  if (clear) { await cb.evaluate(e=>{e.value='';}); await page.waitForTimeout(300); return; }
  await inp.click(); await inp.fill(text); await page.waitForTimeout(1200);
  const it = page.locator('vaadin-combo-box-item').filter({hasText:text}).first();
  console.log('item for',label,text,await it.count());
  await it.click(); await page.waitForTimeout(500);
}
await pick('Разрез 1','Куратор');
await pick('Разрез 2','Заёмщик');
await pick('Разрез 3','',true);
const ob = page.locator('vaadin-combo-box').filter({has:page.locator('[slot=label]',{hasText:'Область'})}).last();
await ob.locator('input').click(); await page.waitForTimeout(4000);
const items = await page.locator('vaadin-combo-box-item').allInnerTexts();
console.log('OBLAST ITEMS',items.map(x=>x.trim()).join(' ; '));
const want = process.argv[2];
const pickIt = want? page.locator('vaadin-combo-box-item').filter({hasText:want}).first() : page.locator('vaadin-combo-box-item').nth(1);
console.log('picked', (await pickIt.innerText()).trim());
await pickIt.click(); await page.waitForTimeout(500);
await page.getByRole('button',{name:'Запустить'}).click();
await page.waitForTimeout(6000);
for (const k of ['Excel','PDF']) {
  const [dl] = await Promise.all([page.waitForEvent('download',{timeout:60000}).catch(e=>null), page.getByRole('button',{name:'Скачать '+k}).click()]);
  if (dl) { const f='.auth/priemka/otchetnost/fo02-'+dl.suggestedFilename(); await dl.saveAs(f); console.log('DL',k,f); } else console.log('NO DOWNLOAD',k);
  await page.waitForTimeout(2000);
}
await page.screenshot({path:'.auth/priemka/otchetnost/4-run.png'});
await ctx.close();

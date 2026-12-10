// items 2/3: registry filters. env MODE=days|sub
import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const {ctx,page}=await open('pr-kredit');
await page.goto(BASE+'borrowers',{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3500);
await page.getByText('Фильтр',{exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(1200);
const rowsTxt=async()=>(await txt(page)).replace(/.*Дефекты \/ Куратор \//,'').slice(0,1800);
const fields=await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box,vaadin-integer-field,vaadin-select')].filter(e=>e.offsetParent).map(e=>e.localName+':'+e.label+'@'+Math.round(e.getBoundingClientRect().x)+','+Math.round(e.getBoundingClientRect().y)));
console.log(fields.join('\n'));
if(process.env.MODE==='days'){
  const f=page.locator('vaadin-integer-field');
  await f.nth(0).locator('input').click(); await page.keyboard.type('1'); await page.keyboard.press('Tab'); await f.nth(1).locator('input').click(); await page.keyboard.type('90'); await page.keyboard.press('Tab'); await page.waitForTimeout(4000); await page.waitForTimeout(3500);
  console.log('ROWS',await rowsTxt());
}
if(process.env.MODE==='sub'){
  const c=page.locator('vaadin-combo-box').filter({hasText:/подгруппа/}).first();
  await c.locator('input').click(); await page.waitForTimeout(1200);
  console.log('SUBOPTS',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(e=>e.innerText.trim()))));
  await page.locator('vaadin-combo-box-item').filter({hasText:/Нет действующих/}).first().click(); await page.keyboard.press('Tab'); await page.waitForTimeout(6000);
  console.log('ROWS',await rowsTxt());
}
await page.screenshot({path:`.auth/priemka/zaemshchik/p3-${process.env.MODE}.png`});
await ctx.close();

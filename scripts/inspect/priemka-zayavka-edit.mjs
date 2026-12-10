// item 2: edit conditions as pr-kredit
import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const login=process.env.LOGIN||'pr-kredit', id=process.argv[2]||'209';
const {ctx,page}=await open(login);
await page.goto(BASE+'loan-applications/'+id,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
await page.locator('vaadin-tab',{hasText:'Условия кредита'}).first().click(); await page.waitForTimeout(2000);
const fields=()=>page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field,vaadin-number-field,vaadin-big-decimal-field,vaadin-integer-field,vaadin-combo-box,vaadin-date-picker,vaadin-select,vaadin-checkbox,jmix-value-picker,vaadin-text-area,vaadin-multi-select-combo-box')].filter(e=>e.offsetParent).map(e=>(e.label||e.getAttribute('label')||e.localName)+'='+(e.value??'')+(e.readonly?'[RO]':'')+(e.disabled?'[DIS]':'')));
console.log((await fields()).join('\n'));

await page.screenshot({path:'.auth/priemka/zayavka/edit-before.png'}); console.log(JSON.stringify(await btns(page)));
const dp=page.locator('vaadin-date-picker').filter({visible:true}).first(); await dp.locator('input').fill('15.01.2027'); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
await page.evaluate(()=>{[...document.querySelectorAll('vaadin-button')].find(b=>b.innerText.trim()==='Сохранить').click()}); await page.waitForTimeout(3500);
console.log('NOTES',JSON.stringify(await notes(page)));
await page.screenshot({path:'.auth/priemka/zayavka/edit-saved.png'});
console.log((await fields()).filter(x=>/date|Дата/.test(x)).join(' | '));
await ctx.close();

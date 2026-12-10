// item 2 on app 210: change sum/term/rate, date; save; graph
import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const id=process.argv[2]||'210';
const {ctx,page}=await open('admin');
await page.goto(BASE+'loan-applications/'+id,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
await page.locator('vaadin-tab',{hasText:'Условия кредита'}).first().click(); await page.waitForTimeout(2000);
const fl=()=>page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field,vaadin-big-decimal-field,vaadin-integer-field,vaadin-date-picker,vaadin-number-field')].filter(e=>e.offsetParent).map(e=>(e.label||e.localName)+'='+(e.value??'')+(e.readonly?'[RO]':'')+'@'+Math.round(e.getBoundingClientRect().x)+','+Math.round(e.getBoundingClientRect().y)));
console.log((await fl()).filter(x=>!/\[RO\]/.test(x)||/Сумма|Срок|ставка/i.test(x)).join('\n'));
await page.screenshot({path:'.auth/priemka/zayavka/edit2-before.png'});

const set=async(sel,v)=>{const l=page.locator(sel).filter({visible:true}).first(); await l.locator('input').fill(v); await page.keyboard.press('Tab'); await page.waitForTimeout(600);};
await set('vaadin-big-decimal-field','1200000'); await set('vaadin-integer-field','48');
const dp=page.locator('vaadin-date-picker').filter({visible:true}).first(); await dp.locator('input').fill('15.01.2027'); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
await page.evaluate(()=>{[...document.querySelectorAll('vaadin-button')].find(b=>b.innerText.trim()==='Сохранить').click()}); await page.waitForTimeout(3500);
console.log('NOTES',JSON.stringify(await notes(page)));
console.log((await fl()).filter(x=>/Сумма|Срок|ставка|Date|Дата/i.test(x)||/=1200000|=48/.test(x)).join('\n'));
console.log((await txt(page)).match(/(было|стало|→)[^/]*/g));
await page.screenshot({path:'.auth/priemka/zayavka/edit2-after.png'});
await ctx.close();

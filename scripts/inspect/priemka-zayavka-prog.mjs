import {open,BASE,txt} from './priemka-a1-lib.mjs';
const {ctx,page}=await open('pr-kredit');
await page.goto(BASE+'loan-programs/46',{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
const vals=()=>page.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(i=>i.offsetParent).map(i=>{const f=i.closest('[label],vaadin-text-field,vaadin-number-field,vaadin-combo-box,vaadin-integer-field,vaadin-big-decimal-field');return (f?.label||'?')+'='+i.value}).filter(x=>!x.endsWith('=')).join(' | '));
for (const t of ['1. Основные данные','2. Сумма и срок','3. Процентные ставки','4. Штрафы','8. Залоговое обеспечение']) {
  await page.getByText(t,{exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(1200);
  console.log('##',t, await vals()); console.log((await txt(page)).replace(/.*Предпросмотр/,'').slice(0,700));
}
await ctx.close();

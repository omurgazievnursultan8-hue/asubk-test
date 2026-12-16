import {open,BASE,txt,btns} from './priemka-a1-lib.mjs';
const {ctx,page}=await open('pr-kredit');
await page.goto(BASE+'loan-applications',{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(2500);
await page.getByRole('button',{name:'Создать',exact:true}).first().click(); await page.waitForTimeout(2500);
await page.mouse.click(1370,269); await page.waitForTimeout(2500);
for (const q of ['ТЕСТ','QA','ПРИЁМКА']) {
await page.mouse.click(910,312); await page.keyboard.press('Control+A'); await page.keyboard.type(q); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
console.log('##',q, await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(c=>c.innerText.trim()).filter(Boolean).slice(0,40).join(' | ')));
}
await ctx.close();

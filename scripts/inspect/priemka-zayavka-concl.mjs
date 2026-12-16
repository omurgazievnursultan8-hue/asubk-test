// item 5: conclusions. env LOGIN, ROW (0..2), VERDICT idx
import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const login=process.env.LOGIN||'admin', id=process.argv[2]||'210', row=+(process.env.ROW||0);
const {ctx,page}=await open(login);
await page.goto(BASE+'loan-applications/'+id,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
await page.locator('vaadin-tab',{hasText:'Заключения'}).first().click(); await page.waitForTimeout(2500);
const cells=page.locator('vaadin-grid-cell-content').filter({hasText:/^(Обязательный (риск|кредитный|залоговый)-?\s?отдел)$/});
console.log('rows',await cells.count());
await cells.nth(row).click(); await page.waitForTimeout(800);
console.log(JSON.stringify(await btns(page)));
await page.locator('vaadin-button').filter({hasText:/^\s*Изменить\s*$/}).filter({visible:true}).last().click().catch(e=>console.log('no edit btn')); await page.waitForTimeout(2500);
await page.screenshot({path:`.auth/priemka/zayavka/concl-${login}-1.png`});
if(process.env.VERDICT!==undefined){
 await page.mouse.click(1317,149); await page.waitForTimeout(800);
 console.log('VOPTS',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-select-item,vaadin-combo-box-item')].map(e=>e.innerText.trim()))));
 await page.locator('vaadin-select-item,vaadin-combo-box-item').filter({hasText:new RegExp(process.env.VERDICT)}).first().click(); await page.waitForTimeout(600);
 await page.mouse.click(602,457); await page.waitForTimeout(700); await page.locator('vaadin-select-item,vaadin-combo-box-item').filter({hasText:/^Внесено$/}).first().click({timeout:3000}).catch(()=>console.log('status RO')); await page.waitForTimeout(500);
 await page.mouse.click(960,300); await page.keyboard.type(process.env.TEXT||'Заключение приёмки А1'); await page.waitForTimeout(500);
 await page.evaluate(()=>{const d=[...document.querySelectorAll('vaadin-dialog-overlay vaadin-button')].find(b=>b.innerText.trim()==='OK'); d&&d.click();}); await page.waitForTimeout(2000);
 await page.evaluate(()=>{[...document.querySelectorAll('vaadin-button')].find(b=>b.innerText.trim()==='Сохранить')?.click()}); await page.waitForTimeout(3000);
 console.log('SAVE',JSON.stringify(await notes(page)));
}
console.log('DLG',await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay')].map(o=>o.innerText.replace(/\n+/g,' / ')).join('|')));
console.log('NOTES',JSON.stringify(await notes(page)));
await ctx.close();

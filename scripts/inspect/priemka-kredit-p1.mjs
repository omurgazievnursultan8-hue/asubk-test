import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const {ctx,page}=await open('pr-kredit');
await page.goto(BASE+'loansCredit',{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3500);
await page.getByRole('button',{name:'Создать кредит'}).first().click(); await page.waitForTimeout(3000);
await page.screenshot({path:'.auth/priemka/kredit/p1-dialog.png'});
console.log('NOTES',JSON.stringify(await notes(page)));
console.log(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay')].map(o=>o.innerText.slice(0,1500)).join('---')));
await ctx.close();

import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const {ctx,page}=await open('admin');
await page.goto(BASE+'loan-programs',{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3500);
const c=await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')));
const i=c.findIndex(x=>/А1 программа/.test(x)); console.log('IDX',i, JSON.stringify(c.slice(Math.max(0,i-1),i+9)));
console.log(JSON.stringify(c.filter(x=>/^(Черновик|На рассмотрении|Действует|Отклонён|Закрыт|На доработке)$/.test(x)).slice(0,12)));
await ctx.close();

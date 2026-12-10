// open application by number, dump card. APP=RS-1040  TAB=optional
import {open,go,dump,shot} from './priemka-a2-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN||'pr-kurator');
const txt=()=>page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
await go(page,'restructuring-applications');
await page.locator('vaadin-grid-cell-content').filter({hasText:process.env.APP||'RS-1040'}).first().dblclick(); await page.waitForTimeout(4000);
console.log(page.url());
if(process.env.TAB){await page.getByRole('tab',{name:new RegExp(process.env.TAB)}).click().catch(()=>page.getByText(new RegExp(process.env.TAB)).first().click()); await page.waitForTimeout(2000);}
const d=await dump(page); console.log('BTNS',d.btns.join(','));console.log('FIELDS',JSON.stringify(d.fields));
console.log((await txt()).slice(380,3500));
await shot(page,'restrukturizatsiya','1b-card-'+(process.env.TAB||'main').replace(/\W/g,''));
await ctx.close();

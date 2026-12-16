// item 1: create individual by INN as pr-kredit
import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN||'pr-kredit');
await page.goto(BASE+'individuals',{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
console.log(JSON.stringify(await btns(page)));
await page.getByRole('button',{name:'Создать',exact:true}).first().click({timeout:8000}).catch(e=>console.log('no create')); await page.waitForTimeout(3000);
console.log(page.url()); await page.screenshot({path:'.auth/priemka/zaemshchik/p1-form.png'});
console.log((await txt(page)).slice(0,1200));
console.log(await page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field,vaadin-date-picker,vaadin-combo-box,vaadin-select,jmix-value-picker,vaadin-text-area')].filter(e=>e.offsetParent).map(e=>(e.label||'?')+'='+(e.value??'')+(e.readonly?'[RO]':'')).join('\n')));
await ctx.close();

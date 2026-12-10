// read agreement tabs + item card summary. AG=83
import {open,go,dump,shot} from './priemka-a2-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN||'pr-kurzalog');
const txt=()=>page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
await go(page,'loan-collateral-agreements/'+(process.env.AG||'83'));
for(const t of (process.env.TABS||'Основное,Обеспеченность кредитов,Предметы залога').split(',')){
  await page.getByRole('tab',{name:new RegExp(t)}).click().catch(()=>page.getByText(new RegExp(t)).first().click()); await page.waitForTimeout(1500);
  console.log('TAB',t,(await txt()).slice(560,2200));
  await shot(page,'zalog','2d-'+t.replace(/\W/g,'').slice(0,12));
}
if(process.env.ITEM){
 await go(page,'loan-collateral-items/'+process.env.ITEM);
 console.log('ITEM',(await txt()).match(/Оценочная стоимость.{0,200}/)?.[0]);
}
await ctx.close();

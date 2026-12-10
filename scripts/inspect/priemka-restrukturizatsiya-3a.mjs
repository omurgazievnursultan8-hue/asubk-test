import {open,go,dump,shot,fill} from './priemka-a2-lib.mjs';
const {ctx,page}=await open('pr-kurator');
const txt=()=>page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
await go(page,'restructuring-applications/40');
await page.getByText('Параметры',{exact:true}).first().click(); await page.waitForTimeout(1500);
await page.getByRole('button',{name:'Сменить дату среза'}).click(); await page.waitForTimeout(2000);
await shot(page,'restrukturizatsiya','3a-cut-dialog');
await page.getByRole('button',{name:'Сохранить',exact:true}).last().click(); await page.waitForTimeout(4000); await shot(page,'restrukturizatsiya','3a-after-cut'); console.log((await txt()).slice(1500,4200));
await ctx.close();

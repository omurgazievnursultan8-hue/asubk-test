// LOGIN=pr-srmik DEPT=SRMIK
import {open,go,dump,shot,fill} from './priemka-a2-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN);
await go(page,'restructuring-applications/40');
await page.getByText('Заключения',{exact:true}).first().click(); await page.waitForTimeout(1500);
await page.locator('vaadin-grid-cell-content').filter({hasText:new RegExp('^'+process.env.DEPT+'$')}).first().click(); await page.waitForTimeout(800);
await page.getByRole('button',{name:'Редактировать / визировать'}).click(); await page.waitForTimeout(2500);
await shot(page,'restrukturizatsiya','5a-'+process.env.DEPT);
const d=await dump(page); console.log(JSON.stringify(d.fields),d.btns.slice(-8).join(','));
if(process.env.VISA){
 await page.locator('textarea').last().fill('ПРИЁМКА-А2: заключение, замечаний нет'); await page.waitForTimeout(500);
 await page.getByRole('button',{name:'Завизировать'}).click(); await page.waitForTimeout(3500);
 console.log('NOTIF',(await dump(page)).notif);
 await page.getByRole('button',{name:'Закрыть'}).last().click().catch(()=>{}); await page.waitForTimeout(1500);
 console.log((await page.evaluate(()=>document.body.innerText)).match(/Ожидают визы.{0,80}|Все заключения.{0,80}/)?.[0]);
 await shot(page,'restrukturizatsiya','5a-after-'+process.env.DEPT);
}
await ctx.close();

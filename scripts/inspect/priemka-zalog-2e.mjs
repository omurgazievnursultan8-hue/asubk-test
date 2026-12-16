// edit share of a row: ROWNO=0023 SHARE=1
import {open,go,dump,shot,fill} from './priemka-a2-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN||'pr-kurzalog');
await go(page,'loan-collateral-agreements/'+(process.env.AG||'83'));
await page.getByText(/Предметы залога \d/).first().click(); await page.waitForTimeout(1500);
await page.locator('vaadin-grid-cell-content').filter({hasText:new RegExp('^'+process.env.ROWNO+'$')}).first().click(); await page.waitForTimeout(500);
await page.getByRole('button',{name:'Изменить',exact:true}).first().click(); await page.waitForTimeout(2000);
await fill(page,'Доля по кредиту',process.env.SHARE);
await page.getByRole('button',{name:'OK',exact:true}).last().click(); await page.waitForTimeout(2500);
await page.getByRole('button',{name:'Сохранить и закрыть'}).click(); await page.waitForTimeout(7000);
console.log((await dump(page)).notif);
await ctx.close();

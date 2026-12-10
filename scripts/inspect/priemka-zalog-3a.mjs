// press a button on Основное tab of agreement and read result. BTN='Зарегистрировать' AG=83
import {open,go,dump,shot} from './priemka-a2-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN||'pr-kurzalog');
const txt=()=>page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
await go(page,'loan-collateral-agreements/'+(process.env.AG||'83'));
await page.getByRole('button',{name:process.env.BTN||'Зарегистрировать',exact:true}).first().click(); await page.waitForTimeout(3500);
const d=await dump(page);
console.log('NOTIF',d.notif,'DLG',d.dlg,'BTNS',d.btns.join(','));
console.log((await txt()).slice(560,2600));
await shot(page,'zalog','3a-'+(process.env.TAG||'reg'));
await ctx.close();

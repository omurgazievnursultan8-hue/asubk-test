import {open,go,dump,shot} from './priemka-a2-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN||'pr-kurator');
const txt=()=>page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
await go(page,'collection');
await page.locator('input').first().fill('АКЫНОВ'); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
await page.getByText(/АКЫНОВ БЕКСУЛТАН/).first().dblclick(); await page.waitForTimeout(3500);
console.log(page.url());
let d=await dump(page); console.log('BTNS',d.btns.join(','),'NOTIF',d.notif);
await shot(page,'vzyskanie','1b-row-dbl');
if(page.url().endsWith('view=registry&page=1')||true){
 await page.getByText(/АКЫНОВ БЕКСУЛТАН/).first().click().catch(()=>{}); await page.waitForTimeout(800);
 await page.getByRole('button',{name:'Открыть требование'}).first().click().catch(()=>{}); await page.waitForTimeout(3500);
 d=await dump(page); console.log(page.url(),'BTNS2',d.btns.join(','),'FIELDS',JSON.stringify(d.fields),d.notif);
 console.log((await txt()).slice(500,2500));
 await shot(page,'vzyskanie','1b-after-open');
}
await ctx.close();

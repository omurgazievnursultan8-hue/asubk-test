// add share rows in one session then save: ROWS=001:5000000,0023:100000  AG=83  ITEM=П-017 ITEMQ=01-А2-0001
import {open,go,dump,shot,pickerBtn,fill,lookupPick} from './priemka-a2-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN||'pr-kurzalog');
const ag=process.env.AG||'83';
await go(page,'loan-collateral-agreements/'+ag);
await page.getByRole('tab',{name:/Предметы залога/}).click().catch(async()=>{await page.getByText(/Предметы залога \d/).click();}); await page.waitForTimeout(1500);
for(const r of (process.env.ROWS||'').split(',').filter(Boolean)){
const [no,share]=r.split(':');
await page.getByRole('button',{name:'Создать',exact:true}).first().click(); await page.waitForTimeout(2500);
await pickerBtn(page,'Предмет залога',0);
await lookupPick(page,process.env.ITEMQ||'01-А2-0001',process.env.ITEM||'П-017');
await pickerBtn(page,'Кредит',0);
const grid=page.locator('vaadin-grid').last();
let found=false;
for(let i=0;i<40&&!found;i+=4){
  await grid.evaluate((g,k)=>g.scrollToIndex(k),i); await page.waitForTimeout(500);
  const rows=await grid.evaluate(g=>[...g.shadowRoot.querySelectorAll('tr')].map(tr=>[...tr.querySelectorAll('td')].map(td=>(td.querySelector('slot')?.assignedNodes()[0]?.innerText||'').trim()).join('|')));
  const idx=rows.findIndex(r=>r.includes(process.env.BORR||'00607202310296')&&r.split('|')[1]===no);
  if(idx>=0){ const tr=(await grid.evaluateHandle((g,j)=>[...g.shadowRoot.querySelectorAll('tr')][j],idx)).asElement(); await tr.click(); found=true; }
}
if(!found) throw new Error('loan not found '+no);
await page.getByRole('button',{name:'Выбрать'}).last().click(); await page.waitForTimeout(1500);
await fill(page,'Доля по кредиту',share);
await page.getByRole('button',{name:'OK',exact:true}).last().click(); await page.waitForTimeout(3000);
console.log('ROW',r,'NOTIF',(await dump(page)).notif);
}
const txt=()=>page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
if(process.env.ROWS){
 await shot(page,'zalog','2c-before-save');
 console.log((await txt()).slice(450,1800));
 await page.getByRole('button',{name:'Сохранить и закрыть'}).click(); await page.waitForTimeout(8000);
 console.log('AFTER SAVE',page.url(),(await dump(page)).notif);
}
await ctx.close();

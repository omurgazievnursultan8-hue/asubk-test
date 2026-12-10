import {open,go,dump,shot,fill,pickerBtn,lookupPick} from './priemka-a2-lib.mjs';
const {ctx,page}=await open('pr-imush');
const txt=()=>page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
await go(page,'fund-assets?date=2026-12-10&section=offers');
await page.getByRole('button',{name:'Зарегистрировать предложение'}).click(); await page.waitForTimeout(3000);
const dlg=(l)=>page.locator('vaadin-dialog-overlay').last();
// select helper in dialog: nth select by label via evaluate click + keyboard
const selOpts=async(label,nth=0)=>{
  const h=await page.evaluateHandle(([l,n])=>[...document.querySelectorAll('vaadin-select,vaadin-combo-box')].filter(x=>x.label===l&&x.offsetParent)[n],[label,nth]);
  return h.asElement();
};
const src=await selOpts('Источник',1); await src.click(); await page.waitForTimeout(800);
console.log('SRC',await page.evaluate(()=>[...document.querySelectorAll('vaadin-select-item')].map(i=>i.textContent.trim())));
await page.keyboard.press('Escape');
for(const l of ['Обязанное лицо','Отчуждатель','Вид имущества','Валюта']){
  const e=await selOpts(l,l==='Обязанное лицо'?1:0).catch(()=>null);
  if(!e){console.log('no',l);continue;}
  await e.evaluate(c=>{c.opened=true;}); await page.waitForTimeout(800);
  console.log(l,await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item,vaadin-select-item')].filter(i=>i.offsetParent).map(i=>i.textContent.trim()).slice(0,12)));
  await page.keyboard.press('Escape');
}
await ctx.close();

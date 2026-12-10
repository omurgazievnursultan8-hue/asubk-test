import {open,go,dump,shot,fill,pickerBtn,lookupPick} from './priemka-a2-lib.mjs';
const {ctx,page}=await open('pr-imush');
const txt=()=>page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
await go(page,'fund-assets?date=2026-12-10&section=offers');
await page.getByRole('button',{name:'Зарегистрировать предложение'}).click(); await page.waitForTimeout(3000);
const dialogRoot='vaadin-dialog-overlay';
// generic: open the nth visible field with given label that sits inside the dialog (last matching)
const field=async(label)=>(await page.evaluateHandle(l=>[...document.querySelectorAll('vaadin-select,vaadin-combo-box,vaadin-text-field,vaadin-date-picker,vaadin-big-decimal-field,jmix-value-picker,vaadin-checkbox')].filter(x=>(x.label===l)&&x.offsetParent).pop(),label)).asElement();
const choose=async(label,idx)=>{ const e=await field(label); await e.evaluate(c=>{ if('opened' in c) c.opened=true; else c.click();}); await page.waitForTimeout(900);
  const items=page.locator('vaadin-select-item:visible, vaadin-combo-box-item:visible'); const n=await items.count(); console.log(label,'items',n, await items.allTextContents().then(a=>a.slice(0,8)));
  await items.nth(idx).click({force:true}); await page.waitForTimeout(1200); };
const typeIn=async(label,val)=>{ const e=await field(label); await e.evaluate(c=>c.querySelector('input,textarea').focus()); await page.keyboard.press('Control+A'); await page.keyboard.type(val); await page.keyboard.press('Tab'); await page.waitForTimeout(400); };
await choose('Источник',1);   // Должник
await choose('Обязанное лицо',0);
console.log(JSON.stringify((await dump(page)).fields.filter(f=>/Обязанное|Отчужд|Затрон|Источник/.test(f))));
await choose('Отчуждатель',0);
await typeIn('Документ основание','Письмо должника');
await typeIn('Номер документа','А2-1');
await typeIn('Дата входящего документа','10.12.2026');
await shot(page,'imushchestvo','1c-filled1');
console.log(JSON.stringify((await dump(page)).fields.filter(f=>/Обязанное|Отчужд|Затрон|Источник|Документ|Номер/.test(f))));
await ctx.close();

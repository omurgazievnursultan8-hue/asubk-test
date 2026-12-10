// node ... <id> ; env LOGIN, ACT=accept|confirm|reject
import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const login=process.env.LOGIN||'pr-kredit', id=process.argv[2]||'210', act=process.env.ACT||'dump';
const {ctx,page}=await open(login);
await page.goto(BASE+'loan-applications/'+id,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
await page.locator('vaadin-tab',{hasText:'Документы'}).first().click(); await page.waitForTimeout(2500);
await page.getByText('Земельный участок — 100000.00').first().click().catch(()=>{});

await page.waitForTimeout(1500);
const labels=()=>page.evaluate(()=>[...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent).map(b=>b.innerText.trim()).filter(Boolean));
console.log('BTNS',JSON.stringify(await labels()));
const word={accept:'Принять',confirm:'Подтвердить ГФ',reject:'Отклонить'}[act];
if(word){
  let n=0;
  for(let k=0;k<12;k++){
    const b=page.locator('vaadin-button',{hasText:new RegExp('^\\s*'+word+'\\s*$')});
    const c=await b.count(); if(!c) break;
    const idx = act==='reject' ? 0 : 0;
    await b.nth(idx).evaluate(e=>e.click()).catch(e=>console.log('click fail',e.message.slice(0,60)));
    await page.waitForTimeout(1200);
    const dlg=await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(o=>o.innerText.replace(/\n+/g,' / ')).join('|'));
    if(dlg){ console.log('DLG',dlg.slice(0,200)); if(act==='reject'){ await page.mouse.click(1024,510); await page.keyboard.type('Скан нечитаем, загрузите заново'); await page.waitForTimeout(500); } await page.locator('vaadin-dialog-overlay vaadin-button, vaadin-confirm-dialog-overlay vaadin-button').filter({hasText:/^\s*(OK|ОК|Подтвердить|Отклонить|Принять|Да)\s*$/}).last().click().catch(()=>console.log('dlg ok fail')); await page.waitForTimeout(1200); }
    n++; if(act==='reject') break;
    if(n>=12) break;
  }
  console.log('DONE',act,n,JSON.stringify(await notes(page)));
  await page.evaluate(()=>{[...document.querySelectorAll('vaadin-button')].find(b=>b.innerText.trim()==='Сохранить')?.click()}); await page.waitForTimeout(3500); console.log('SAVE',JSON.stringify(await notes(page)));
}
console.log((await txt(page)).match(/Собрано обязательных[^/]*|Принято специалистом[^/]*\/[^/]*|Подтверждено ГФ[^/]*\/[^/]*/g));
await page.screenshot({path:`.auth/priemka/zayavka/docs-${login}-${act}.png`});
await ctx.close();

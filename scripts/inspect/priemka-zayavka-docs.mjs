// item 4: documents tab. env LOGIN, ACT=upload|accept|dump
import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const login=process.env.LOGIN||'admin', id=process.argv[2]||'210';
const {ctx,page}=await open(login);
await page.goto(BASE+'loan-applications/'+id,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
await page.locator('vaadin-tab',{hasText:'Документы'}).first().click(); await page.waitForTimeout(2500);
console.log('FILEINPUTS',await page.locator('input[type=file]').count(), 'UPLOADS',await page.locator('vaadin-upload').count());
await page.screenshot({path:'.auth/priemka/zayavka/docs-1.png',fullPage:false});
if(process.env.ACT==='upload'){
  const n=await page.locator('input[type=file]').count();
  for(let i=0;i<n;i++){ await page.locator('input[type=file]').nth(i).setInputFiles('.auth/priemka/zayavka/doc.txt').catch(e=>console.log('fail',i,e.message.slice(0,80))); await page.waitForTimeout(1500); }
  await page.waitForTimeout(2000);
  console.log('NOTES',JSON.stringify(await notes(page)));
  console.log((await txt(page)).match(/Собрано обязательных[^/]*/));
  await page.screenshot({path:'.auth/priemka/zayavka/docs-2.png'});
}
if(process.env.ACT==='upload'||process.env.SAVE){ await page.evaluate(()=>{[...document.querySelectorAll('vaadin-button')].find(b=>b.innerText.trim()==='Сохранить').click()}); await page.waitForTimeout(3500); console.log('SAVE',JSON.stringify(await notes(page))); }
await ctx.close();

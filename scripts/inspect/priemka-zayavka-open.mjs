// node priemka-zayavka-open.mjs <login> [id]  -> opens card, dumps header+tab list+buttons
import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const login=process.argv[2]||'pr-kredit'; let id=process.argv[3];
const {ctx,page}=await open(login);
if(!id){
  await page.goto(BASE+'loan-applications',{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
  await page.locator('vaadin-grid-cell-content',{hasText:'З-2026-000322'}).first().dblclick(); await page.waitForTimeout(4000);
  console.log('URL',page.url());
} else { await page.goto(BASE+'loan-applications/'+id,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000); }
console.log((await txt(page)).slice(0,1500)); console.log(JSON.stringify(await btns(page)));
await page.screenshot({path:'.auth/priemka/zayavka/open-'+login+'.png'});
await ctx.close();

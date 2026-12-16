// node priemka-zayavka-tabs.mjs <login> <id> <tab1,tab2,...> [edit]
import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const [login,id,tabs,edit]=process.argv.slice(2);
const {ctx,page}=await open(login);
await page.goto(BASE+'loan-applications/'+id+(edit?'':'?mode=readonly'),{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
const vals=()=>page.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(i=>i.offsetParent&&i.value).map(i=>{const f=i.getRootNode().host||i.closest('vaadin-text-field,vaadin-number-field,vaadin-combo-box,vaadin-integer-field,vaadin-big-decimal-field,vaadin-date-picker,vaadin-select');return ((f&&f.label)||i.closest('[label]')?.label||'?')+'='+i.value}).join(' | '));
for (const t of tabs.split(',')) {
  await page.locator('vaadin-tab',{hasText:t}).first().click().catch(()=>console.log('no tab',t)); await page.waitForTimeout(2000);
  const s=(await txt(page)); const i=s.indexOf('История /');
  console.log('## TAB',t,'\n',s.slice(i>0?i+9:0,(i>0?i+9:0)+1800),'\nINPUTS:',await vals(),'\nBTN',JSON.stringify(await btns(page)));
  await page.screenshot({path:`.auth/priemka/zayavka/tab-${login}-${id}-${encodeURIComponent(t).slice(0,20)}.png`});
}
await ctx.close();

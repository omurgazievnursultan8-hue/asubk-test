import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const {ctx,page}=await open('admin');
await page.goto(BASE+'collateral-subtype-definitions',{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
console.log(JSON.stringify(await btns(page)));
console.log((await txt(page)).slice(0,2500));
if(process.env.ADD){ await page.locator('vaadin-button',{hasText:'Добавить недостающие'}).first().click(); await page.waitForTimeout(4000); console.log('NOTES',JSON.stringify(await notes(page))); console.log((await txt(page)).slice(0,3500)); }
await page.screenshot({path:'.auth/priemka/zayavka/subtypes.png'});
await ctx.close();

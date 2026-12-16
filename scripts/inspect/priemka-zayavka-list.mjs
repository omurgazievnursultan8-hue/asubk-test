import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const login=process.argv[2]||'pr-kredit';
const {ctx,page}=await open(login);
await page.goto(BASE+'loan-applications',{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
console.log((await txt(page)).replace(/.*Запрашиваемый срок \//,'').slice(0,900));
await ctx.close();

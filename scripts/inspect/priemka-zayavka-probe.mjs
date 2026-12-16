import {open,BASE,txt,btns} from './priemka-a1-lib.mjs';
const [login,route]=[process.argv[2],process.argv[3]];
const {ctx,page}=await open(login);
await page.goto(BASE+route,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
console.log(page.url()); console.log((await txt(page)).slice(0,1800)); console.log(JSON.stringify(await btns(page)));
await page.screenshot({path:'.auth/priemka/zayavka/probe.png'});
await ctx.close();

// usage: node ... <login> <route> [shotname]
import { open, BASE, cells, buttons, fields, main } from './priemka-s0b-lib.mjs';
const [login,route,shot='look']=process.argv.slice(2);
const {ctx,page}=await open(login);
await page.goto(BASE+route,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
console.log('URL',page.url());
console.log('TXT',(await main(page)));
console.log('BTN',(await buttons(page)).join(' ; '));
console.log('FLD',(await fields(page)).join(' | '));
console.log('CELLS',(await cells(page)).slice(0,60).join(' | '));
await page.screenshot({path:`.auth/priemka/orgstruktura/${shot}.png`});
await ctx.close();

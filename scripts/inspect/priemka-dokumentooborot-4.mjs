import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
const login=process.argv[2], route=process.argv[3];
const {ctx,page}=await open(login);
await page.goto(BASE+route,{waitUntil:'networkidle'});await page.waitForTimeout(3000);
console.log(page.url(),'\nBTN',(await buttons(page)).join(' ; '));
console.log((await cells(page)).join(' | ').slice(0,3000));
await page.screenshot({path:`.auth/priemka/dokumentooborot/list-${login}-${route.replace(/\W+/g,'_')}.png`});
await ctx.close();

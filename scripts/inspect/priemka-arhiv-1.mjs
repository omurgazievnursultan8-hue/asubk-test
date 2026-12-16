import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
const [login,route,rowtext,btn]=process.argv.slice(2);
const {ctx,page}=await open(login);
await page.goto(BASE+route,{waitUntil:'networkidle'});await page.waitForTimeout(3500);
if(rowtext&&rowtext!=='-'){await page.locator('vaadin-grid-cell-content',{hasText:rowtext}).first().dblclick();await page.waitForTimeout(3000);}
console.log('BTN',(await buttons(page)).join(' ; '));
if(btn&&btn!=='-'){await page.locator('vaadin-button',{hasText:btn}).first().dblclick();await page.waitForTimeout(3000);}
console.log((await fields(page)).join('\n'));
console.log((await main(page)).slice(0,1500));
console.log((await buttons(page)).join(' ; '));
await page.screenshot({path:`.auth/priemka/arhiv/p1-${login}.png`});
await ctx.close();

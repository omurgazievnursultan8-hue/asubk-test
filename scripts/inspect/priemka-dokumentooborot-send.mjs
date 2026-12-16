import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
// usage: send.mjs <login> <docpath> <search1> [search2]
const [login,route,...names]=process.argv.slice(2);
const {ctx,page}=await open(login);
await page.goto(BASE+route,{waitUntil:'networkidle'});await page.waitForTimeout(3000);
for (const nm of names){
  await page.locator('vaadin-button',{hasText:'Отправить на исполнение'}).first().click();await page.waitForTimeout(2000);
  const inp=page.locator('input[role=combobox]').last();
  await inp.fill(nm);await page.waitForTimeout(2500);
  await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await page.waitForTimeout(800);
  await page.screenshot({path:`.auth/priemka/dokumentooborot/send-${nm.replace(/\W+/g,'')}.png`});
  await page.getByRole('button',{name:'OK',exact:true}).click();await page.waitForTimeout(3000);
  console.log('after',nm,page.url());
  console.log('BTN',(await buttons(page)).join(' ; '));
  console.log((await cells(page)).join(' | ').slice(0,800));
}
await page.screenshot({path:`.auth/priemka/dokumentooborot/send-after-${login}.png`});
await ctx.close();

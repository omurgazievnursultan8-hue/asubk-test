import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
// usage: 3.mjs <login> <action>   actions: notif | take | open
const [login,act,arg]=process.argv.slice(2);
const {ctx,page}=await open(login);
await page.goto(BASE+'tasks',{waitUntil:'networkidle'});await page.waitForTimeout(3000);
if(act==='notif'){
  await page.locator('vaadin-button',{hasText:/^Уведомления/}).last().click();await page.waitForTimeout(3000);
  console.log(page.url());
  console.log(await page.evaluate(()=>document.body.innerText.slice(0,2500).replace(/\n+/g,' / ')));
  await page.screenshot({path:`.auth/priemka/zadaniya/notif-${login}.png`});
}
if(act==='tab'){
  await page.getByText(arg).first().click();await page.waitForTimeout(2500);
  console.log((await buttons(page)).join(' ; '));
  console.log((await cells(page)).join(' | ').slice(0,800));
  await page.screenshot({path:`.auth/priemka/zadaniya/tab-${login}.png`});
}
if(act==='btn'){
  await page.locator('vaadin-button',{hasText:arg}).first().click();await page.waitForTimeout(3000);
  console.log('DLG',await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay,vaadin-notification-card')].map(d=>d.innerText).join('|')));
  console.log((await fields(page)).join('\n'));
  console.log((await buttons(page)).join(' ; '));
  console.log((await cells(page)).join(' | ').slice(0,800));
  await page.screenshot({path:`.auth/priemka/zadaniya/btn-${login}.png`});
}
if(act==='open'){
  await page.locator('vaadin-grid-cell-content',{hasText:arg}).first().click();await page.waitForTimeout(3000);
  console.log(page.url());
  console.log((await buttons(page)).join(' ; '));
  console.log(await page.evaluate(()=>document.body.innerText.slice(0,2000).replace(/\n+/g,' / ')));
  await page.screenshot({path:`.auth/priemka/zadaniya/open-${login}.png`});
}
await ctx.close();

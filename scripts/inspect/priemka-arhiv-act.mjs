import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
// usage: act.mjs <login> <route> <folder no> <button text> [dialog fill: label=value;...]  (dialog buttons: pass final button text after '::')
const [login,route,folder,btn,fill,fin]=process.argv.slice(2);
const {ctx,page}=await open(login);
await page.goto(BASE+route,{waitUntil:'networkidle'});await page.waitForTimeout(3500);
if(folder!=='-'){
  const row=page.locator('vaadin-grid-cell-content',{hasText:folder}).first();
  await row.evaluate(el=>{const tr=el.assignedSlot.parentElement.parentElement;const first=tr.children[0].querySelector('slot').assignedNodes()[0];(first.querySelector('vaadin-checkbox')||first).click();});
  await page.waitForTimeout(800);
}
await page.locator('vaadin-button',{hasText:btn}).first().click();await page.waitForTimeout(2500);
console.log('DLG',await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(d=>d.innerText.replace(/\n+/g,' / ')).join('|')));
console.log((await fields(page)).slice(-12).join('\n'));
await page.screenshot({path:`.auth/priemka/arhiv/act-${login}-dlg.png`});
if(fin){ if(fill&&fill.includes('=')){const [l,v]=fill.split('=');const c=page.getByRole('combobox',{name:l}).last();await c.click();await c.fill(v);await page.waitForTimeout(2000);await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await page.waitForTimeout(1000);}else if(fill){await page.locator('vaadin-text-area textarea').last().fill(fill);}
  await page.getByRole('button',{name:fin,exact:true}).last().click();await page.waitForTimeout(700);await page.screenshot({path:'.auth/priemka/arhiv/act-quick.png'});console.log('Q',await page.evaluate(()=>document.body.innerText.replace(/\n+/g,' / ').slice(0,300)));await page.waitForTimeout(2500);
  console.log('NOTIF',await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText)));
  console.log((await cells(page)).join(' | ').slice(0,1200));
  await page.screenshot({path:`.auth/priemka/arhiv/act-${login}-after.png`});
}
await ctx.close();

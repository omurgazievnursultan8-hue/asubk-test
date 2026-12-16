import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
// usage: card.mjs <login> <route> <folder> <btn|-> [fill 'Label=value;Label2=value' or 'text:xxx'] [final btn]
const [login,route,folder,btn,fill,fin]=process.argv.slice(2);
const {ctx,page}=await open(login);
await page.goto(BASE+route,{waitUntil:'networkidle'});await page.waitForTimeout(3500);
await page.locator('vaadin-grid-cell-content',{hasText:folder}).first().dblclick();await page.waitForTimeout(3000);
const txt=()=>page.evaluate(()=>document.body.innerText.replace(/\n+/g,' / '));
if(btn!=='-'){
  await page.locator('vaadin-button',{hasText:btn}).first().click();await page.waitForTimeout(2500);
  console.log('DLG',await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(d=>d.innerText.replace(/\n+/g,' / ')).join('|')).then(s=>s.slice(0,700)));
  await page.screenshot({path:`.auth/priemka/arhiv/card-${login}-dlg.png`});
  if(fill){
    for(const part of fill.split(';')){
      if(part.startsWith('text:')){await page.locator('vaadin-text-area textarea, vaadin-text-field input').last().fill(part.slice(5));continue;}
      if(part.startsWith('int:')){await page.locator('vaadin-integer-field input').last().fill(part.slice(4));continue;}
      if(part.startsWith('date:')){const d=page.locator('vaadin-date-picker input').last();await d.fill(part.slice(5));await page.keyboard.press('Enter');await page.waitForTimeout(500);continue;}
      const [l,v]=part.split('=');const c=page.getByRole('combobox',{name:l}).last();await c.click();await c.fill(v);await page.waitForTimeout(2000);await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await page.waitForTimeout(1000);
    }
    await page.screenshot({path:`.auth/priemka/arhiv/card-${login}-filled.png`});
  }
  if(fin){await page.getByRole('button',{name:fin}).last().click();await page.waitForTimeout(3500);
    console.log('NOTIF',await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText)));}
}
console.log('FINAL',(await txt()).slice(-1800));
await page.screenshot({path:`.auth/priemka/arhiv/card-${login}.png`});
await ctx.close();

import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
// usage: act.mjs <login> <tab text|-> <row text> <button text|-> [fill text] [date dd.mm.yyyy]
const [login,tab,row,btn,txt,date]=process.argv.slice(2);
const {ctx,page}=await open(login);
await page.goto(BASE+'tasks',{waitUntil:'networkidle'});await page.waitForTimeout(3000);
if(tab!=='-'){await page.getByText(tab).first().click();await page.waitForTimeout(2500);}
await page.locator('vaadin-grid-cell-content',{hasText:row}).first().click();await page.waitForTimeout(3000);
const panelText=()=>page.evaluate(()=>{const p=[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-popover-overlay,[class*=drawer],section')].map(e=>e.innerText).join('||');return document.body.innerText.replace(/\n+/g,' / ').slice(-1500)});
if(btn!=='-'){
  await page.locator('vaadin-button',{hasText:btn}).last().click();await page.waitForTimeout(2500);
  console.log('AFTER CLICK:',await panelText());
  console.log((await fields(page)).join('\n'));
  if(txt){
    const ta=page.locator('vaadin-text-field input, vaadin-text-area textarea').last();
    await page.evaluate((t)=>{const f=[...document.querySelectorAll('vaadin-text-field,vaadin-text-area')].filter(e=>e.required).pop();f.value=t;f.dispatchEvent(new CustomEvent('change',{bubbles:true}));f.dispatchEvent(new CustomEvent('input',{bubbles:true}));},txt);
    if(date){const d=page.locator('vaadin-date-picker input').last();await d.fill(date);await page.keyboard.press('Enter');}
    await page.waitForTimeout(500);
    await page.screenshot({path:`.auth/priemka/zadaniya/act-${login}-pre.png`});
    console.log('DLGBTN',await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay vaadin-button, vaadin-dialog vaadin-button')].map(b=>b.innerText.trim())));
    await page.evaluate(()=>{const b=[...document.querySelectorAll('vaadin-button')].filter(e=>e.innerText.trim()==='OK').pop();b.click();});
    await page.waitForTimeout(3000);
  }
}
console.log('FINAL:',await panelText());
console.log('NOTIF',await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText)));
await page.screenshot({path:`.auth/priemka/zadaniya/act-${login}.png`});
await ctx.close();

// usage: node ... <login> <route> <stepsfile.json>   steps: [["click","text"],["fill","label","value"],["wait",ms],["shot","name"],["dump"],["key","Enter"],["type","text"],["clickrole","button","name"]]
import fs from 'fs';
import { open, BASE, cells, buttons, fields, main } from './priemka-s0b-lib.mjs';
const [login,route,stepsf]=process.argv.slice(2);
const steps=JSON.parse(fs.readFileSync(stepsf,'utf8'));
const {ctx,page}=await open(login);
await page.goto(BASE+route,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(2500);
const dump=async()=>{
  console.log('  URL',page.url().replace(BASE,''));
  console.log('  TXT',(await main(page)).slice(0,1200));
  console.log('  BTN',(await buttons(page)).join(' ; ').slice(0,800));
  console.log('  FLD',(await fields(page)).join(' | ').slice(0,1200));
  console.log('  DLG',await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(o=>o.innerText.replace(/\s+/g,' ').slice(0,700)).join(' || ')));
  console.log('  NOTIF',await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(o=>o.innerText.replace(/\s+/g,' ')).join(' || ')));
};
for(const s of steps){
  const [op,a,b]=s;
  try{
  if(op==='click'){ await page.getByText(a,{exact:b!==false&&b!=='loose'}).locator('visible=true').first().click({timeout:8000}); await page.waitForTimeout(1500);}
  else if(op==='btn'){ await page.getByRole('button',{name:a,exact:true}).locator('visible=true').first().click({timeout:8000}); await page.waitForTimeout(1800);}
  else if(op==='fill'){ const f=page.locator(`vaadin-text-field,vaadin-text-area,vaadin-integer-field,vaadin-big-decimal-field,vaadin-number-field,vaadin-combo-box,vaadin-date-picker,vaadin-password-field`).filter({has:page.locator(`label:text-is("${a}")`)}).locator('visible=true').first(); const inp=f.locator('input,textarea').first(); await inp.click(); await inp.fill(b); await page.waitForTimeout(500);}
  else if(op==='pick'){ const f=page.locator('vaadin-combo-box,vaadin-select,vaadin-multi-select-combo-box').filter({has:page.locator(`label:text-is("${a}")`)}).locator('visible=true').first(); await f.locator('input').first().click(); await page.waitForTimeout(600); if(b&&b!=='*'){ await page.keyboard.type(b); await page.waitForTimeout(1200);} const o=page.locator('vaadin-combo-box-item,vaadin-select-item').locator('visible=true').first(); await o.click({timeout:6000}); await page.waitForTimeout(700);}
  else if(op==='dfill'){ const inp=page.locator('vaadin-text-field,vaadin-text-area,vaadin-integer-field,vaadin-big-decimal-field,vaadin-number-field,vaadin-date-picker,vaadin-password-field').locator('visible=true').nth(a).locator('input,textarea').first(); await inp.click(); await inp.fill(b); await page.keyboard.press('Tab'); await page.waitForTimeout(500);}
  else if(op==='dpick'){ const f=page.locator('vaadin-combo-box,vaadin-select,vaadin-multi-select-combo-box').locator('visible=true').nth(a); await f.locator('input').first().click(); await page.waitForTimeout(600); if(b&&b!=='*'){ await page.keyboard.type(b); await page.waitForTimeout(1500);} const o=page.locator('vaadin-combo-box-item,vaadin-select-item').locator('visible=true').first(); await o.click({timeout:6000}); await page.waitForTimeout(700);}
  else if(op==='key'){ await page.keyboard.press(a); await page.waitForTimeout(800);}
  else if(op==='type'){ await page.keyboard.type(a); await page.waitForTimeout(500);}
  else if(op==='wait'){ await page.waitForTimeout(a);}
  else if(op==='goto'){ await page.goto(BASE+a,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(2000);}
  else if(op==='shot'){ await page.screenshot({path:`.auth/priemka/orgstruktura/${a}.png`}); }
  else if(op==='dump'){ console.log('DUMP',a||''); await dump(); }
  else if(op==='eval'){ console.log('EVAL',JSON.stringify(await page.evaluate(a)).slice(0,3000)); }
  else if(op==='cells'){ console.log('CELLS',(await cells(page)).slice(0,+a||80).join(' | ').slice(0,3000)); }
  }catch(e){ console.log('ERR step',JSON.stringify(s),e.message.split('\n')[0]); }
}
await ctx.close();

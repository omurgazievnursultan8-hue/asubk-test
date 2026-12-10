import { chromium } from 'playwright-core';
export const BASE='https://fkftest.okmot.kg/';
export async function open(login='admin', pw=null){
  const prof = login==='admin' ? (process.env.AP||'.auth/profile-priemka-b') : '.auth/profile-'+login;
  const ctx = await chromium.launchPersistentContext(prof,{channel:'chrome',headless:true,ignoreHTTPSErrors:true,viewport:{width:1920,height:1080}});
  const page = ctx.pages()[0]||await ctx.newPage();
  await page.goto(BASE,{waitUntil:'networkidle',timeout:60000});
  if (page.url().includes('/login')) {
    await page.fill('input[name=username]',login); await page.fill('input[name=password]',pw||(login==='admin'?'admin':'Priemka-2026'));
    await Promise.all([page.waitForNavigation({waitUntil:'networkidle'}).catch(()=>{}),page.keyboard.press('Enter')]);
    await page.waitForTimeout(4000);
  }
  return {ctx,page};
}
export const cells = page => page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')));
export const buttons = page => page.evaluate(()=>[...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&!b.closest('[slot=drawer]')).map(b=>(b.innerText.trim()||b.getAttribute('title')||'?')+(b.hasAttribute('disabled')?' [off]':'')));
export const fields = page => page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field,vaadin-password-field,vaadin-combo-box,vaadin-checkbox,vaadin-select,vaadin-multi-select-combo-box,vaadin-date-picker,vaadin-text-area,vaadin-integer-field,vaadin-big-decimal-field,vaadin-date-time-picker')].filter(e=>!e.closest('[slot=drawer]')).map(e=>`${e.localName.replace('vaadin-','')}:${(e.label||'').trim()}${e.required?'*':''}${e.disabled?'(dis)':''}${e.readonly?'(ro)':''}=${(e.value??e.checked??'')+''}`.slice(0,90)));
export const main = page => page.evaluate(()=>{const m=document.querySelector('vaadin-app-layout')||document.body; const clone=m.cloneNode(true); clone.querySelectorAll('[slot=drawer]').forEach(e=>e.remove()); return clone.innerText.replace(/\n+/g,' / ').slice(0,1500);});

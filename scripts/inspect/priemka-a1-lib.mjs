import { chromium } from 'playwright-core';
export const BASE='https://fkftest.okmot.kg/';
export async function open(login='admin',pw){
  pw = pw || (login==='admin'?'admin':'Priemka-2026');
  const dir = login==='admin' ? '.auth/profile-a1-admin' : '.auth/profile-'+login;
  const ctx = await chromium.launchPersistentContext(dir,{channel:'chrome',headless:true,ignoreHTTPSErrors:true,viewport:{width:1920,height:1080}});
  const page = ctx.pages()[0]||await ctx.newPage();
  await page.goto(BASE,{waitUntil:'networkidle',timeout:60000}).catch(()=>{});
  if (page.url().includes('/login')) {
    await page.fill('input[name=username]',login); await page.fill('input[name=password]',pw);
    await Promise.all([page.waitForNavigation({waitUntil:'networkidle'}).catch(()=>{}), page.keyboard.press('Enter')]);
    await page.waitForTimeout(4000);
  }
  return {ctx,page};
}
export const txt=(page)=>page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||document.body.innerText).replace(/\n+/g,' / '));
export const btns=(page)=>page.evaluate(()=>[...document.querySelectorAll('vaadin-button,button')].filter(b=>!b.closest('[slot=drawer]')&&b.offsetParent).map(b=>((b.innerText||b.getAttribute('title')||b.getAttribute('aria-label')||'?').trim())+(b.hasAttribute('disabled')?'[off]':'')));
export const notes=(page)=>page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText.trim()));

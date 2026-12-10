import { chromium } from 'playwright-core';
export const BASE = 'https://fkftest.okmot.kg/';
export const PW = 'Priemka-2026';
export async function open(login, pass) {
  const ctx = await chromium.launchPersistentContext('.auth/profile-kp-' + (login==='admin'?'su':login), { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080}});
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(BASE, { waitUntil:'networkidle', timeout:60000 });
  if (new URL(page.url()).pathname.startsWith('/login')) {
    await page.fill('input[name=username]',login); await page.fill('input[name=password]',pass||(login==='admin'?'admin':PW));
    await Promise.all([page.waitForNavigation({waitUntil:'networkidle'}).catch(()=>{}), page.keyboard.press('Enter')]);
    await page.waitForTimeout(4000);
  }
  return { ctx, page, shot: (n)=>page.screenshot({path:`.auth/priemka-kp/${n}.png`}) };
}
export const cells = page => page.evaluate(() => [...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean));
export const toolbar = page => page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b => !b.closest('[slot=drawer]') && b.offsetParent).map(b => ((b.innerText||b.getAttribute('title')||b.getAttribute('aria-label')||'').trim() || (b.id||b.querySelector('vaadin-icon')?.getAttribute('icon')||'?')) + (b.hasAttribute('disabled') ? ' [off]' : ' [ON]')));
export const notes = page => page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText));

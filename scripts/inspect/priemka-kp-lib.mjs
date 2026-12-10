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
// третий заход: устоявшееся чтение кнопок (опрос каждые 500 мс, пока три чтения подряд не совпадут, максимум 10 с)
export async function settledToolbar(page, maxMs = 10000) {
  const read = async () => (await toolbar(page)).filter(x => !x.startsWith('?')).sort().join(' ; ');
  const hist = []; const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    hist.push(await read());
    const n = hist.length;
    if (n >= 3 && hist[n-1] === hist[n-2] && hist[n-2] === hist[n-3]) { const st = Date.now() - t0; await page.waitForTimeout(3000); const late = await read(); return { stable: true, ms: st, value: hist[n-1], late: late === hist[n-1] ? 'same' : late, variants: [...new Set(hist)].length }; }
    await page.waitForTimeout(500);
  }
  return { stable: false, ms: Date.now() - t0, value: hist[hist.length-1], variants: [...new Set(hist)].length };
}
export async function selectRow(page, name) {
  await page.goto(BASE + 'loan-programs?pagination_firstResult=0&pagination_maxResults=100', { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(2500);
  await page.locator('vaadin-grid-cell-content').filter({ hasText: name }).first().click({ timeout: 10000 });
}
export const stdBtns = page => page.evaluate(() => ['createButton', 'editButton', 'readButton', 'removeButton'].map(i => { const b = document.getElementById(i); return i + (b ? (b.offsetParent ? (b.hasAttribute('disabled') ? '[off]' : '[ON]') : '[hidden]') : '[none]'); }).join(' '));

// Read-only survey: users, roles, gov decisions. Usage: node ... "route||dblclickText||buttonName" ...
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const ctx = await chromium.launchPersistentContext('.auth/profile-priemka-b', {
  channel: 'chrome', headless: true, ignoreHTTPSErrors: true, viewport: { width: 1920, height: +(process.env.VH||1080) },
});
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60000 });
if (page.url().includes('/login')) {
  await page.fill('input[name=username]', 'admin'); await page.fill('input[name=password]', 'admin');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }).catch(() => {}), page.keyboard.press('Enter')]);
  await page.waitForTimeout(4000);
}
const dump = () => page.evaluate(() => {
  const drawer = document.querySelector('vaadin-app-layout [slot=drawer]');
  const out = el => !drawer || !drawer.contains(el);
  const q = s => [...document.querySelectorAll(s)].filter(out);
  return {
    url: location.pathname,
    buttons: q('vaadin-button').map(e => (e.innerText || e.getAttribute('title') || '').trim()).filter(Boolean),
    fields: q('vaadin-text-field,vaadin-password-field,vaadin-combo-box,vaadin-checkbox,vaadin-select,vaadin-multi-select-combo-box,vaadin-date-picker,vaadin-text-area,vaadin-email-field,vaadin-integer-field,vaadin-big-decimal-field')
      .map(e => `${e.localName.replace('vaadin-','')}:${(e.label||e.getAttribute('label')||'').trim()}${e.required?'*':''}${e.disabled?'(dis)':''}${e.readonly?'(ro)':''}`),
    tabs: q('vaadin-tab').map(e => e.innerText.trim()),
    cells: q('vaadin-grid-cell-content').map(e => (e.innerText || '').trim().replace(/\s+/g, ' ')).slice(0, 3000),
    text: (document.querySelector('main, vaadin-app-layout')?.innerText || '').slice(0, 3000),
  };
});
const menu = await page.evaluate(() => [...document.querySelectorAll('vaadin-app-layout [slot=drawer] a')].map(e => (e.innerText||'').trim().split('\n')[0] + ' -> ' + (e.getAttribute('href')||'')));
console.log('MENU', JSON.stringify(menu));
for (const spec of process.argv.slice(2)) {
  const [route, dbl, act] = spec.split('||');
  await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60000 }).catch(()=>{});
  await page.waitForTimeout(2500);
  if (dbl) { await page.locator('vaadin-grid-cell-content').filter({ hasText: dbl }).first()[process.env.CLICK?'click':'dblclick']({ timeout: 8000 }).catch(e => console.log('dbl fail', e.message.slice(0,80))); await page.waitForTimeout(3000); }
  if (act) { await page.getByRole('button', { name: act }).first().click({ timeout: 8000 }).catch(e => console.log('act fail', e.message.slice(0,80))); await page.waitForTimeout(3000); }
  const o = await dump();
  console.log('=====', spec, '=>', o.url);
  console.log('BTN', o.buttons.join(' | ')); console.log('TABS', o.tabs.join(' | ')); console.log('FIELDS', o.fields.join(' | '));
  console.log('CELLS', o.cells.join(' · ')); console.log('TEXT', o.text.replace(/\n+/g,' / ').slice(0, +(process.env.TXT||200)));
  await page.screenshot({ path: `.auth/priemka/step0/b/${spec.replace(/[^\w]+/g,'_').slice(0,50)}.png` });
}
await ctx.close();

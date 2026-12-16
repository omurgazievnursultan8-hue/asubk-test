// Verify new users: login, menu, gov-decisions (read-only: select rows, read button states). Usage: node ... <login>
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const login = process.argv[2];
const extra = { 'pr-admin': ['loan-programs'], 'pr-kredit': ['loan-applications'], 'pr-glavnyy': [] }[login];
const ctx = await chromium.launchPersistentContext('.auth/profile-'+login, { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080}});
const page = ctx.pages()[0] || await ctx.newPage();
const shot = n => page.screenshot({ path:`.auth/priemka/step0/b/verify-${login}-${n}.png` });
await page.goto(BASE, { waitUntil:'networkidle', timeout:60000 });
if (page.url().includes('/login')) {
  await page.fill('input[name=username]',login); await page.fill('input[name=password]','Priemka-2026');
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle'}).catch(()=>{}), page.keyboard.press('Enter')]);
  await page.waitForTimeout(4000);
}
console.log('AFTER LOGIN url:', page.url(), '| errors:', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-login-form, .error, [role=alert]')].map(e=>e.innerText.trim()).filter(Boolean))));
await shot('main');
const menu = async () => page.evaluate(async () => {
  const drawer = document.querySelector('vaadin-app-layout [slot=drawer]');
  const all = () => [...drawer.querySelectorAll('vaadin-side-nav-item')];
  for (let k=0;k<4;k++) { all().forEach(i => { i.expanded = true; }); await new Promise(r=>setTimeout(r,300)); }
  const depth = el => { let d=0, p=el.parentElement; while (p && p!==drawer) { if (p.localName==='vaadin-side-nav-item') d++; p=p.parentElement; } return d; };
  const label = el => [...el.childNodes].filter(n=>n.nodeType===3 || (n.nodeType===1 && !n.slot && n.localName!=='vaadin-side-nav-item' && n.localName!=='vaadin-icon')).map(n=>n.textContent.trim()).join(' ').trim();
  const r = all().map(i => '  '.repeat(depth(i)) + label(i) + '  [' + (i.getAttribute('path')||'') + ']');
  return r.length ? r : [...drawer.querySelectorAll('a')].map(a=>a.innerText.trim()+' -> '+a.getAttribute('href'));
});
console.log('DRAWER TEXT:', JSON.stringify(await page.evaluate(()=>{const d=document.querySelector('vaadin-app-layout [slot=drawer]'); return (d?.innerText||'').replace(/\n+/g,' | ');})));
console.log('MENU:\n' + (await menu()).join('\n'));
await shot('menu');
const toolbar = () => page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b => !b.closest('[slot=drawer]') && b.offsetParent).map(b => ((b.innerText||b.getAttribute('title')||b.getAttribute('aria-label')||'').trim() || (b.id||b.className||b.querySelector('vaadin-icon')?.getAttribute('icon')||'?')) + (b.hasAttribute('disabled') ? ' [off]' : ' [ON]')));
const listInfo = async (tag) => {
  const o = await page.evaluate(() => {
    const g = document.querySelector('vaadin-grid');
    const heads = g ? [...g.querySelectorAll('vaadin-grid-sorter, vaadin-grid-cell-content')].slice(0, 0) : [];
    const hdr = g ? [...g.shadowRoot.querySelectorAll('thead th, [part~=header-cell]')].map(e=>e.innerText.trim()) : [];
    return { url: location.pathname, title: document.querySelector('h1,h2,.jmix-view-title')?.innerText, text: (document.querySelector('main, vaadin-app-layout')?.innerText||'').slice(0,300).replace(/\n+/g,' / '), size: g?.items?.length ?? null };
  });
  console.log(tag, JSON.stringify(o));
};
for (const route of ['gov-decisions', ...(extra||[])]) {
  await page.goto(BASE+route, { waitUntil:'networkidle' }).catch(()=>{}); await page.waitForTimeout(3000);
  await listInfo('ROUTE '+route);
  const info = await page.evaluate(() => {
    const g = document.querySelector('vaadin-grid'); if (!g) return null;
    const cols = [...g.querySelectorAll('vaadin-grid-column, vaadin-grid-sort-column, vaadin-grid-column-group')].map(c => c.header || c.getAttribute('header') || c.path || '');
    const ths = [...g.querySelectorAll('vaadin-grid-cell-content')].slice(0, 30).map(e=>e.innerText.trim()).filter(Boolean);
    return { cols, ths: ths.slice(0, 25) };
  });
  console.log('GRID', JSON.stringify(info));
  console.log('TOOLBAR', (await toolbar()).join(' ; '));
  await shot(route);
  if (route === 'gov-decisions') {
    // read-only: select one row per status by clicking the row's cell
    const statuses = ['Черновик','На рассмотрении','Действует','Отклонён'];
    for (const st of statuses) {
      const cell = page.locator('vaadin-grid-cell-content').filter({hasText:new RegExp('^\\s*'+st+'\\s*$')}).first();
      if (await cell.count() === 0) { console.log('STATUS', st, 'no rows'); continue; }
      await cell.click({timeout:5000}).catch(e=>console.log('click fail',st));
      await page.waitForTimeout(1200);
      console.log('STATUS', st, '=>', (await toolbar()).join(' ; '));
      await shot('sel-'+st);
    }
    const n = await page.evaluate(() => [...document.querySelectorAll('vaadin-grid-cell-content')].filter(e=>/^(Черновик|На рассмотрении|Действует|Отклонён|Закрыт|Утверждён)/.test(e.innerText.trim())).map(e=>e.innerText.trim()));
    console.log('STATUS CELLS visible:', JSON.stringify(n));
  }
}
await ctx.close();

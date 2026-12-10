// Items 6-12 (+A). Usage: node priemka-gr-06-12.mjs <user> <cmd> [args...]
// cmds: tab97 | create NAME NUM | row SEARCH | press SEARCH BTN [REASON] | card SEARCH | list [SEARCH] | url PATH | docs97 ...
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const [USER, cmd, ...A] = process.argv.slice(2);
const PROF = USER==='admin' ? '.auth/profile-priemka' : '.auth/profile-'+USER;
const ctx = await chromium.launchPersistentContext(PROF, { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080} });
const page = ctx.pages()[0] || await ctx.newPage();
page.setDefaultTimeout(8000);
const TAG = process.env.TAG || 'x';
const shot = n => page.screenshot({ path:`.auth/priemka/gr-${TAG}-${n}.png` });
const notes = () => page.evaluate(() => [...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText.replace(/\n+/g,' / ')));
const btns = () => page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&!b.closest('[slot=drawer]')&&(b.innerText||b.getAttribute('title')||'').trim()).map(b=>(b.innerText||b.getAttribute('title')).trim()+(b.hasAttribute('disabled')?'[off]':'')));
const cells = () => page.evaluate(() => [...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean));
const body = () => page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
const dialogs = () => page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(e=>e.innerText.replace(/\n+/g,' / ')));
const invalid = () => page.evaluate(()=>[...document.querySelectorAll('[invalid]')].map(e=>(e.label||e.localName)+': '+(e.errorMessage||'')));
const login = async (route='gov-decisions') => {
  await page.goto(BASE+route,{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
  if (new URL(page.url()).pathname.startsWith('/login')) { await page.fill('input[name=username]',USER); await page.fill('input[name=password]', USER==='admin'?'admin':'Priemka-2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); await page.goto(BASE+route,{waitUntil:'networkidle'}); await page.waitForTimeout(2500); }
};
const search = async (t) => { const f = page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Поиск")')}).locator('input').first(); await f.fill(t); await page.keyboard.press('Enter'); await page.waitForTimeout(2500); };
const select = async (t) => { await search(t); await page.locator('vaadin-grid-cell-content').filter({hasText:t}).first().click(); await page.waitForTimeout(900); };
const press = async (name) => { await page.locator('vaadin-button').filter({hasText:new RegExp('^\\s*'+name+'\\s*$')}).first().click({timeout:3000}); await page.waitForTimeout(2000); };
const okBtn = () => page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last();
const rowOf = async (t) => { const c = await cells(); const i = c.findIndex(x=>x.includes(t)); return i<0 ? null : c.slice(i, i+9); };
await login(process.env.ROUTE || 'gov-decisions');
console.log('USER', USER, 'cmd', cmd, A.join('|'), 'url', page.url());

if (cmd==='tab97') {
  await page.goto(BASE+'gov-decisions/97',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
  await page.locator('vaadin-tab').filter({hasText:'Кредитные программы'}).first().click(); await page.waitForTimeout(1500);
  console.log('CELLS', JSON.stringify((await cells()).slice(-8))); await shot('97-programs');
}
if (cmd==='create') {
  const [NAME, NUM] = A;
  await page.getByRole('button',{name:'Создать'}).first().click(); await page.waitForTimeout(3500);
  const setText = async (label,val) => { const f=page.locator('vaadin-text-field,vaadin-text-area').filter({has:page.locator(`label:text-is("${label}")`)}).first(); await f.locator('input,textarea').first().fill(val); };
  await setText('Наименование',NAME); await setText('Краткое наименование',NAME); await setText('Номер решения',NUM);
  await page.mouse.click(774,196); await page.waitForTimeout(2500);
  await page.locator('vaadin-grid-cell-content').filter({hasText:/^\s*Постановление Кабинета Министров КР\s*$/}).first().click(); await page.waitForTimeout(1000);
  if (await page.getByRole('button',{name:'Выбрать'}).count()) await page.getByRole('button',{name:'Выбрать'}).first().click().catch(()=>{}); await page.waitForTimeout(1000);
  const d = page.locator('vaadin-date-picker').filter({has:page.locator('label:text-is("Дата решения")')}).first(); await d.locator('input').fill('10.12.2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  await shot('create-filled'); await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).first().click(); await page.waitForTimeout(3000);
  console.log('AFTER', page.url(), JSON.stringify(await notes())); await shot('create-saved'); console.log('INVALID', JSON.stringify(await invalid()));
}
if (cmd==='row') { await search(A[0]); console.log('ROW', JSON.stringify(await rowOf(A[0]))); await page.locator('vaadin-grid-cell-content').filter({hasText:A[0]}).first().click().catch(()=>{}); await page.waitForTimeout(800); console.log('BTN', JSON.stringify(await btns())); await shot('row'); }
if (cmd==='press') {
  const [S, B, REASON] = A; await select(S); console.log('ROW before', JSON.stringify(await rowOf(S))); console.log('BTN before', JSON.stringify(await btns()));
  await press(B); console.log('DLG', JSON.stringify(await dialogs())); console.log('NOTIFY0', JSON.stringify(await notes())); await shot('press-'+B.slice(0,4)+'-dlg');
  if (await page.locator('textarea:visible').count()) { if (REASON) await page.locator('textarea:visible').last().fill(REASON); await page.waitForTimeout(400); }
  if (await okBtn().count()) { await okBtn().click().catch(e=>console.log('ok fail')); await page.waitForTimeout(2500); }
  console.log('NOTIFY1', JSON.stringify(await notes())); console.log('DLG after', JSON.stringify(await dialogs())); console.log('INVALID', JSON.stringify(await invalid())); await shot('press-'+B.slice(0,4)+'-after');
  if (process.env.CANCEL) await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{});
  await search(S); console.log('ROW after', JSON.stringify(await rowOf(S)));
}
if (cmd==='card') {
  await select(A[0]); console.log('LIST BTN', JSON.stringify(await btns()));
  await page.locator('vaadin-button').filter({hasText:/^\s*Просмотр\s*$/}).first().click(); await page.waitForTimeout(3000);
  console.log('URL', page.url()); console.log('CARD BTN', JSON.stringify(await btns())); console.log('FIELDS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field,vaadin-text-area,vaadin-date-picker,jmix-value-picker,vaadin-combo-box')].filter(e=>e.offsetParent).map(e=>e.label+'='+e.value+(e.readonly?'(ro)':''))))); console.log('BODY', (await body()).slice(300,1500)); await shot('card');
  const tb = page.locator('vaadin-tab').filter({hasText:'История'}).first(); if (await tb.count()) { await tb.click(); await page.setViewportSize({width:1920,height:4000}); await page.waitForTimeout(2500); { for (const ix of [0,10,20,30]) { await page.evaluate((i)=>{ const g=[...document.querySelectorAll('vaadin-grid')].filter(e=>e.offsetParent).pop(); g&&g.scrollToIndex(i); },ix); await page.waitForTimeout(700); const hc = await cells(); const hi = hc.lastIndexOf('Файл'); console.log('HIST@'+ix, JSON.stringify(hc.slice(hi+1))); } }; await shot('card-hist'); }
}
if (cmd==='list') {
  const c = await cells(); console.log('HEAD', JSON.stringify(c.slice(0,10))); await shot('list');
  console.log('N cells', c.length); console.log('STATUSES', JSON.stringify([...new Set(c.filter(x=>/^(Черновик|На рассмотрении|Действует|Отклонён|Закрыт|На доработке)$/.test(x)))]));
  console.log('FILTERS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box,vaadin-select,vaadin-multi-select-combo-box')].filter(e=>e.offsetParent).map(e=>e.label+'='+(e.value??JSON.stringify(e.selectedItems||[]))))));
  await search(A[0]||'ПР-1012-06'); await page.waitForTimeout(2500); const c2 = await cells(); console.log('N after', c2.length, 'rows', c2.filter(x=>/^РЕШ-|^РАСП-|^РКМ/.test(x)).join(',')); console.log('AFTER SEARCH', JSON.stringify(c2.slice(0,30))); await shot('list-search');
}
if (cmd==='docs97') {
  // A[0]: del | main ; opens 97 read-only card, docs tab
  const openDocs = async () => { await page.goto(BASE+'gov-decisions/97',{waitUntil:'networkidle'}); await page.waitForTimeout(3000); await page.locator('vaadin-tab').filter({hasText:'Документы'}).first().click(); await page.waitForTimeout(1500); };
  await openDocs(); console.log('URL', page.url()); console.log('DOCS before', JSON.stringify((await cells()).slice(-12))); console.log('BTN', JSON.stringify(await btns())); await shot('docs-before');
  const target = A[0]==='del' ? 'Постановление-ПР' : 'Приложение-ПР';
  await page.locator('vaadin-grid-cell-content').filter({hasText:target}).first().click(); await page.waitForTimeout(800); console.log('BTN sel', JSON.stringify(await btns()));
  const act = A[0]==='del' ? 'Удалить' : 'Сделать основным';
  await press(act).catch(e=>console.log('PRESS FAIL (disabled?)', act)); console.log('DLG', JSON.stringify(await dialogs())); console.log('NOTIFY', JSON.stringify(await notes())); console.log('DOCS after press', JSON.stringify((await cells()).slice(-12))); await shot('docs-'+A[0]+'-pressed');
  if (await okBtn().count()) { const t = await dialogs(); if (t.length) { await okBtn().click().catch(()=>{}); await page.waitForTimeout(1500); console.log('DLG OK pressed; DOCS', JSON.stringify((await cells()).slice(-12)), JSON.stringify(await notes())); } }
  await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last().click().catch(()=>console.log('card OK fail')); await page.waitForTimeout(2500); console.log('AFTER card OK', page.url(), JSON.stringify(await notes()));
  await openDocs(); console.log('DOCS reopened', JSON.stringify((await cells()).slice(-12))); await shot('docs-'+A[0]+'-reopened');
}
if (cmd==='draftedit') {
  // pr-glavnyy opens draft by URL A[0] (id), tries to type in Наименование, OK, reopen
  await page.goto(BASE+'gov-decisions/'+A[0],{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
  console.log('URL', page.url()); console.log('BTN', JSON.stringify(await btns())); console.log('FIELDS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field,vaadin-text-area,vaadin-date-picker,jmix-value-picker')].filter(e=>e.offsetParent).map(e=>e.label+'='+e.value+(e.readonly?'(ro)':'(rw)'))))); await shot('url-open');
  const f = page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Наименование")')}).first().locator('input').first();
  await f.fill('ИЗМЕНЕНО pr-glavnyy').catch(e=>console.log('fill fail', e.message.slice(0,60))); await page.waitForTimeout(500);
  await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last().click().catch(()=>console.log('OK fail')); await page.waitForTimeout(2500); console.log('NOTIFY', JSON.stringify(await notes()), page.url());
  await page.goto(BASE+'gov-decisions/'+A[0],{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
  console.log('REOPEN name', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field')].filter(e=>e.label==='Наименование').map(e=>e.value)))); await shot('url-reopened');
}
if (cmd==='del') {
  await select(A[0]); console.log('BTN', JSON.stringify(await btns())); await press('Удалить'); console.log('DLG', JSON.stringify(await dialogs())); console.log('NOTIFY0', JSON.stringify(await notes()));
  console.log('FIELDS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-text-area,vaadin-text-field')].filter(e=>e.offsetParent&&e.label!=='Поиск').map(e=>e.label+'|req='+!!e.required)))); await shot('delete-dialog');
  if (A[1] && await page.locator('textarea:visible').count()) { await page.locator('textarea:visible').last().fill(A[1]); }
  if (process.env.EMPTY_FIRST) { await okBtn().click().catch(()=>{}); await page.waitForTimeout(1500); console.log('EMPTY OK ->', JSON.stringify(await notes()), JSON.stringify(await invalid())); await page.locator('textarea:visible').last().fill(A[1]).catch(()=>{}); }
  await okBtn().click().catch(()=>console.log('ok fail')); await page.waitForTimeout(2500); console.log('NOTIFY1', JSON.stringify(await notes())); await search(A[0]); console.log('ROW after', JSON.stringify(await rowOf(A[0])), 'cells', (await cells()).length); await shot('delete-after');
}
if (cmd==='pickdec') {
  // new loan program -> decision picker (ROUTE=loan-programs); lists decision rows, then Отмена, Отмена
  await page.locator('vaadin-button').filter({hasText:/^\s*Создать\s*$/}).first().click(); await page.waitForTimeout(3500);
  await page.mouse.click(1038,317); await page.waitForTimeout(2500);
  for (let i=0;i<40;i+=4) { await page.evaluate((i)=>{ const g=[...document.querySelectorAll('vaadin-grid')].filter(e=>e.offsetParent).pop(); g&&g.scrollToIndex(i); },i); await page.waitForTimeout(300); }
  await page.evaluate(()=>{ const g=[...document.querySelectorAll('vaadin-grid')].filter(e=>e.offsetParent).pop(); g&&g.scrollToIndex(0); }); await page.waitForTimeout(500);
  const c = await cells(); console.log('PICKER', c.length, 'has 0020:', c.some(x=>x.includes('РЕШ-2026-0020')), 'has 0021:', c.some(x=>x.includes('РЕШ-2026-0021'))); console.log('HEAD', JSON.stringify(c.slice(0,8))); await shot('picker-dec');
  const cnt = await page.evaluate(()=>(document.querySelector('vaadin-dialog-overlay')?.innerText||'').match(/\d+ строк\S*/)?.[0]); console.log('COUNT', cnt);
  await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{}); await page.waitForTimeout(800);
  await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{}); await page.waitForTimeout(1500); console.log('URL after cancel', page.url());
}
if (cmd==='pickapp') {
  // pr-kredit: loan-applications -> Создать -> program picker -> list programs -> Отмена x2. Never saves.
  await page.getByRole('button',{name:'Создать'}).first().click(); await page.waitForTimeout(4000);
  const pb = await page.getByText('Кредитная программа',{exact:true}).locator('visible=true').last().boundingBox();
  await page.mouse.click(1370, pb.y + 33); await page.waitForTimeout(3000);
  for (let i=0;i<60;i+=4) { await page.evaluate((i)=>{ const g=[...document.querySelectorAll('vaadin-grid')].filter(e=>e.offsetParent).pop(); g&&g.scrollToIndex(i); },i); await page.waitForTimeout(300); }
  await page.evaluate(()=>{ const g=[...document.querySelectorAll('vaadin-grid')].filter(e=>e.offsetParent).pop(); g&&g.scrollToIndex(0); }); await page.waitForTimeout(500);
  const c = await cells(); console.log('COUNT', await page.evaluate(()=>(document.body.innerText.match(/\d+ строк\S*/g)||[]).join(' ; ')));
  console.log('PICKER n', c.length, 'has 46:', c.some(x=>x.includes('ПРИЁМКА 10.12 программа')), JSON.stringify(c.slice(0,12))); await shot('picker-app');
  console.log('HIT', JSON.stringify(c.filter(x=>x.includes('ПРИЁМКА'))));
  await page.getByRole('button',{name:'Отмена'}).last().click().catch(()=>{}); await page.waitForTimeout(1000); await page.getByRole('button',{name:'Отмена'}).last().click().catch(()=>{}); await page.waitForTimeout(1500); console.log('AFTER CANCEL', page.url());
}
if (cmd==='progs') { await page.waitForTimeout(500); console.log('PROGS', JSON.stringify((await cells()).filter(x=>/^(Черновик|Действует|На рассмотрении|Закрыт|Отклонён)$/.test(x)||x.includes('ПРИЁМКА 10.12')).slice(0,12))); const ci=(await cells()); const i=ci.findIndex(x=>x.includes('ПРИЁМКА 10.12 программа')); console.log('ROW46', JSON.stringify(ci.slice(i,i+9))); }
await ctx.close();

// Item 5b: create read-only role, assign to pr-admin, rerun program creation. Usage: node ... <step>
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const step = process.argv[2];
const USER='admin';
const PROF='.auth/profile-a1-admin';
const ctx = await chromium.launchPersistentContext(PROF, { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:+(process.env.VH||1080)} });
const page = ctx.pages()[0] || await ctx.newPage();
page.setDefaultTimeout(8000);
const shot = n => page.screenshot({ path:`.auth/priemka/zayavka/prog-${n}.png` });
const notes = () => page.evaluate(() => [...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText));
const btns = () => page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&!b.closest('[slot=drawer]')&&(b.innerText||b.getAttribute('title')||'').trim()).map(b=>(b.innerText||b.getAttribute('title')).trim()+(b.hasAttribute('disabled')?'[off]':'')));
const cells = () => page.evaluate(() => [...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean));
const body = () => page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
const login = async (route) => {
  if (process.env.RELOGIN) await ctx.clearCookies();
  await page.goto(BASE+route,{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
  if (new URL(page.url()).pathname.startsWith('/login')) { await page.fill('input[name=username]',USER); await page.fill('input[name=password]', USER==='admin'?'admin':'Priemka-2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); await page.goto(BASE+route,{waitUntil:'networkidle'}); await page.waitForTimeout(3000); }
};
console.log('USER', USER, 'step', step);

if (step==='roleform') {
  await login('sec/resource-role-models');
  await page.locator('vaadin-button').filter({hasText:/^\s*Создать\s*$/}).first().click(); await page.waitForTimeout(3000);
  console.log('URL', page.url()); console.log('BODY', (await body()).slice(600,2500)); console.log('BTN', JSON.stringify(await btns())); await shot('roleform');
}
const fillRole = async () => {
  await page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Название")')}).locator('input').first().fill('Приёмка: чтение справочников');
  await page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Код")')}).locator('input').first().fill('priemka-read-refs');
  await page.locator('vaadin-text-area').filter({has:page.locator('label:text-is("Описание")')}).locator('textarea').first().fill('Только чтение — учётки приёмки 10.12');
};
if (step==='rolepolicy') {
  await login('sec/resource-role-models/new'); await fillRole();
  await page.locator('vaadin-menu-bar-button, vaadin-button').filter({hasText:/^\s*Создать\s*$/}).last().click(); await page.waitForTimeout(1200); await shot('policy-menu');
  await page.getByText('Политика сущностей',{exact:true}).first().click(); await page.waitForTimeout(2500); await shot('entity-policy');
  await page.locator('vaadin-combo-box').filter({has:page.locator('label:text-is("Сущность")')}).first().click(); await page.waitForTimeout(1500);
  console.log('ENTITY OPTIONS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(e=>e.innerText.trim()).slice(0,8)))); await shot('entity-options');
  console.log('FIELDS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field,vaadin-combo-box,vaadin-select,vaadin-checkbox,vaadin-radio-group,vaadin-multi-select-combo-box')].filter(e=>e.offsetParent).map(e=>e.localName+'|'+e.label+'|'+(e.value??e.checked)))));
}
const addPolicy = async (menuItem) => {
  await page.locator('vaadin-menu-bar-button, vaadin-button').filter({hasText:/^\s*Создать\s*$/}).last().click(); await page.waitForTimeout(1000);
  await page.getByText(menuItem,{exact:true}).first().click(); await page.waitForTimeout(2000);
};
const dlgDump = async (tag) => { console.log(tag,'FIELDS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog vaadin-text-field,vaadin-dialog vaadin-combo-box,vaadin-dialog vaadin-checkbox,vaadin-dialog vaadin-select,vaadin-dialog vaadin-radio-group,vaadin-dialog-overlay vaadin-checkbox,vaadin-dialog-overlay vaadin-combo-box')].filter(e=>e.offsetParent).map(e=>e.localName.replace('vaadin-','')+'|'+e.label+'|'+(e.value??e.checked))))); };
const pickEntity = async () => { await page.locator('vaadin-combo-box').filter({has:page.locator('label:text-is("Сущность")')}).first().click(); await page.waitForTimeout(1000); await page.locator('vaadin-combo-box-item').filter({hasText:'Все сущности (*)'}).first().click(); await page.waitForTimeout(500); };
const tick = async (label) => { await page.locator('vaadin-checkbox').filter({has:page.locator(`label:text-is("${label}")`)}).first().click(); await page.waitForTimeout(300); };
const dlgOk = async () => { await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last().click(); await page.waitForTimeout(1500); };
const rows = async () => (await cells());
if (step==='rolecreate' || step==='roleprobe2' || step==='roleprobe3') {
  await login('sec/resource-role-models/new'); await fillRole();
  await addPolicy('Политика сущностей'); await pickEntity(); await tick('Просмотреть'); await shot('entity-filled'); await dlgOk();
  console.log('after entity', JSON.stringify((await rows()).slice(0,12)), JSON.stringify(await notes()));
  await addPolicy('Политика атрибутов сущностей'); await shot('attr-dialog'); await dlgDump('ATTR');
  await pickEntity(); await page.waitForTimeout(1500); await shot('attr-wild'); console.log('ATTR rows', JSON.stringify((await cells()).slice(-12)), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay vaadin-checkbox, vaadin-dialog vaadin-checkbox, vaadin-checkbox')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.label||'')+'='+e.checked).slice(0,12))));
  console.log('ATTR text', (await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-dialog')].map(e=>e.innerText).join('|'))).replace(/\n+/g,' / ').slice(0,600));
}
if (step==='roleprobe3' || step==='rolecreate') {
  const SAVE = step==='rolecreate';
  await page.mouse.click(1015,513); await page.waitForTimeout(500); await shot('attr-ticked'); await dlgOk();
  console.log('after attr', JSON.stringify((await cells()).slice(5,20)));
  await addPolicy('Политика экранов'); await shot('screen-dialog');
  console.log('SCREEN text', (await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-dialog')].map(e=>e.innerText).join('|'))).replace(/\n+/g,' / ').slice(0,500));
  await page.locator('vaadin-combo-box').filter({has:page.locator('label')}).last().click().catch(()=>{}); await page.waitForTimeout(1200);
  console.log('SCREEN OPTIONS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(e=>e.innerText.trim()).slice(0,6)))); await shot('screen-options');
  if (SAVE) {
    await page.locator('vaadin-combo-box-item').filter({hasText:'Все экраны (*)'}).first().click(); await page.waitForTimeout(600);
    const menuCb = await page.locator('vaadin-checkbox').filter({has:page.locator('label:text-is("Выдать права на пункт меню")')}).first().evaluate(e=>e.checked); console.log('menu checkbox default checked =', menuCb);
    if (menuCb) await page.locator('vaadin-checkbox').filter({has:page.locator('label:text-is("Выдать права на пункт меню")')}).first().click();
    await shot('screen-filled'); await dlgOk();
    console.log('POLICIES', JSON.stringify((await cells()).slice(5,30)));
    await shot('role-before-save');
    await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last().click(); await page.waitForTimeout(3000);
    console.log('SAVED', page.url(), JSON.stringify(await notes())); await shot('role-saved');
  }
}
if (step==='sanity') {
  await login('gov-decisions');
  for (const st of ['Черновик','На рассмотрении','Действует','Отклонён','На доработке']) {
    const c = page.locator('vaadin-grid-cell-content').filter({hasText:new RegExp('^\\s*'+st+'\\s*$')}).first();
    if (!(await c.count())) { console.log(st,'no rows'); continue; }
    await c.click(); await page.waitForTimeout(1000); console.log('STATUS', st, JSON.stringify((await btns()).filter(b=>!/pagination|Уведомления/.test(b)))); }
  await shot('sanity');
}
const openProg = async () => { await login('loan-programs'); await page.locator('vaadin-button').filter({hasText:/^\s*Создать\s*$/}).first().click(); await page.waitForTimeout(3500); };
if (step==='progpicker') {
  await openProg(); await page.mouse.click(1038,317); await page.waitForTimeout(3000); await shot('decision-picker');
  console.log('NOTIFY', JSON.stringify(await notes()), 'btns', JSON.stringify(await btns()));
  const seen = new Map();
  for (let k=0;k<25;k++) { (await cells()).forEach(c=>seen.set(c,1)); await page.evaluate(n=>{const gs=[...document.querySelectorAll('vaadin-grid')]; const g=gs[gs.length-1]; if (g) g.scrollToIndex(n);}, k*8); await page.waitForTimeout(250); }
  console.log('CELLS', JSON.stringify([...seen.keys()].filter(c=>!/^(Наименование|Краткое наименование|Статус)$/.test(c))));
}
if (step==='cmp') {
  await login('gov-decisions'); await page.waitForTimeout(1500);
  const lst = new Map(); 
  for (let k=0;k<12;k++) { const c = await cells(); for (let i=0;i<c.length;i++) if (/^(РЕШ|РАСП|РКМКР|ПОСТ)-\d{4}-\d{4}$/.test(c[i])) lst.set(c[i], c[i-1]); await page.evaluate(n=>{const g=document.querySelector('vaadin-grid'); g.scrollToIndex(n);}, k*6); await page.waitForTimeout(300); }
  console.log('LIST decisions', lst.size, JSON.stringify([...lst.entries()].filter(([c,s])=>s!=='Действует')));
  await openProg(); await page.mouse.click(1038,317); await page.waitForTimeout(3000);
  const pick = new Set();
  for (let k=0;k<25;k++) { (await cells()).forEach(c=>{ if (/^(РЕШ|РАСП|РКМКР|ПОСТ)-\d{4}-\d{4}$/.test(c)) pick.add(c); }); await page.evaluate(n=>{const gs=[...document.querySelectorAll('vaadin-grid')]; const g=gs[gs.length-1]; if (g) g.scrollToIndex(n);}, k*6); await page.waitForTimeout(250); }
  console.log('PICKER decisions', pick.size);
  console.log('PICKER statuses', JSON.stringify([...pick].map(c=>c+':'+lst.get(c))));
  console.log('NOT in picker', JSON.stringify([...lst.keys()].filter(c=>!pick.has(c)).map(c=>c+':'+lst.get(c))));
}
const combo = async (x,y,pref) => { await page.mouse.click(x,y); await page.waitForTimeout(1200);
  const items = await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item,vaadin-multi-select-combo-box-item')].map(e=>e.innerText.trim()));
  if (pref) await page.keyboard.type(pref, {delay:50}); await page.waitForTimeout(800);
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(300); await page.keyboard.press('Enter'); await page.waitForTimeout(600); await page.keyboard.press('Tab');
  return JSON.stringify(items.slice(0,4)); };
const lookup = async (x,y,rowText) => { await page.mouse.click(x,y); await page.waitForTimeout(2500);
  if (rowText) for (let i=0;i<40;i+=4) { if (await page.locator('vaadin-grid-cell-content').filter({hasText:rowText}).count()) break; await page.evaluate((i)=>{ const g=[...document.querySelectorAll('vaadin-grid')].filter(e=>e.offsetParent).pop(); g&&g.scrollToIndex(i); },i); await page.waitForTimeout(500); }
  const rowc = rowText ? page.locator('vaadin-grid-cell-content').filter({hasText:rowText}).first() : page.locator('vaadin-grid-cell-content').filter({hasNotText:/^\s*$/}).nth(3);
  await rowc.click({timeout:6000}).catch(e=>console.log('lookup row fail',x,y)); await page.waitForTimeout(600);
  await page.locator('vaadin-button').filter({hasText:/^\s*Выбрать\s*$/}).last().click({timeout:4000}).catch(e=>console.log('Выбрать fail')); await page.waitForTimeout(1500); };
const tabErr = () => page.evaluate(()=>[...document.querySelectorAll('vaadin-tab')].map(e=>e.innerText.trim().replace(/\n/g,' ')));
const lb = async (t) => { const b = await page.getByText(t,{exact:true}).locator('visible=true').first().boundingBox(); if (!b) throw new Error('no label '+t); return b; };
const comboL = async (t,pref) => { const b = await lb(t); return combo(b.x+100, b.y+33, pref); };
const lookupL = async (t,dx,rowText) => { const b = await lb(t); return lookup(b.x+dx, b.y+33, rowText); };
const tab1 = async () => {
  await page.locator('input:visible').first().fill('ПРИЁМКА-А1 программа с диапазоном'); console.log('name ok');
  await page.locator('textarea:visible').first().fill('Программа для приёмки А1: диапазон суммы и срока');
  await lookup(1038,317,'РЕШ-2026-0020');
  await page.locator('vaadin-date-picker input').first().fill('10.12.2026'); await page.keyboard.press('Enter');
  console.log('вид', (await comboL('Вид кредита')).slice(0,80)); console.log('валюта', (await comboL('Валюта','KGS')).slice(0,40));
  console.log('назначение', (await comboL('Назначение кредита')).slice(0,60)); console.log('источник', (await comboL('Источник финансирования')).slice(0,60));
  await lookupL('Отрасль',303,'Машиностроение'); const bb2 = await lb('Ответственные сотрудники'); await page.mouse.click(bb2.x+677, bb2.y+33); await page.waitForTimeout(2500); await page.mouse.click(865,387); await page.waitForTimeout(1500); console.log('EMP items', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(e=>e.innerText.trim()).slice(0,6)))); await page.getByText('ТЕМИРЛАН УУЛУ ТОБОКЕЛ').first().click(); await page.waitForTimeout(600); await page.getByText('Выбор значения',{exact:true}).first().click(); await page.waitForTimeout(600); await page.getByRole('button',{name:'Добавить'}).last().click(); await page.waitForTimeout(1000); await shot('employees-picker');
  await page.locator('vaadin-button').filter({hasText:/^\s*Выбрать\s*$/}).last().click().catch(()=>console.log('emp Выбрать fail')); await page.waitForTimeout(1200);
};
if (step==='progfill1') {
  await openProg(); await tab1(); await shot('tab1-filled'); console.log('TABS', JSON.stringify(await tabErr()));
  console.log('FIELDS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('[invalid]')].filter(e=>e.offsetParent).map(e=>(e.closest('vaadin-form-item')?.innerText||e.localName).split('\n')[0]))));
}
if (step==='progtabs') {
  await openProg(); await tab1(); console.log('TABS', JSON.stringify(await tabErr()));
  for (const n of ['2. Сумма и срок','3. Процентные ставки','4. Штрафы','6. Платежи и расчеты','8. Залоговое обеспечение']) {
    await page.locator('vaadin-tab').filter({hasText:n}).first().click(); await page.waitForTimeout(1500);
    await shot('tab-'+n.slice(0,1));
    console.log('TAB', n, 'LABELS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-form-item')].filter(e=>e.offsetParent&&e.querySelector('[invalid]')).map(e=>e.innerText.split('\n')[0]))));
    console.log('TAB', n, 'ALL', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-form-item')].filter(e=>e.offsetParent).map(e=>e.innerText.split('\n')[0]+(e.querySelector('[invalid]')?'*':'')))));
  }
}
const dlgFields = () => page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay *, vaadin-dialog *')].filter(e=>e.offsetParent&&/^vaadin-(text-field|big-decimal-field|integer-field|number-field|combo-box|select|checkbox|date-picker|text-area)$/.test(e.localName)).map(e=>e.localName.replace('vaadin-','')+'|'+e.label+'|'+(e.value??e.checked)));
const gotoTab = async (n) => { await page.locator('vaadin-tab').filter({hasText:n}).first().click(); await page.waitForTimeout(1200); };
const pickCb = async () => { const bx = await page.locator('vaadin-grid-cell-content').filter({hasText:/^\s*\d[\d\s]*(,\d+)?\s*$/}).first().boundingBox(); await page.mouse.click(494, bx.y+bx.height/2); };
const pickFirstRow = async () => { await page.locator('vaadin-checkbox[aria-label="Select Row"], input[aria-label="Select Row"]').first().click({force:true}).catch(async()=>{ await pickCb(); }); await page.waitForTimeout(500); await page.locator('vaadin-button').filter({hasText:/^\s*Выбрать\s*$/}).last().click(); await page.waitForTimeout(1500); };
const tab2 = async () => {
  await gotoTab('2. Сумма и срок');
  await page.getByRole('button',{name:'Добавить'}).nth(0).click(); await page.waitForTimeout(1500); await pickCb(); await page.waitForTimeout(500); await page.locator('vaadin-button').filter({hasText:/^\s*Выбрать\s*$/}).last().click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Добавить'}).nth(1).click(); await page.waitForTimeout(1500); await shot('t2-term-dialog'); console.log('TERM dlg cells', JSON.stringify((await cells()).slice(0,10)));
  await pickCb(); await page.waitForTimeout(500); await page.locator('vaadin-button').filter({hasText:/^\s*Выбрать\s*$/}).last().click(); await page.waitForTimeout(1500);
  await shot('t2-done');
};
const tab3 = async () => { await gotoTab('3. Процентные ставки'); console.log('rate', await combo(695,364)); await page.waitForTimeout(500); await shot('t3-done'); };
const tab4 = async () => { await gotoTab('4. Штрафы'); await combo(636,381); await combo(1268,381); await shot('t4-done'); };
const tab6 = async () => {
  await gotoTab('6. Платежи и расчеты');
  await page.mouse.click(1490,263); await page.keyboard.press('Control+A'); await page.keyboard.type('15'); await page.keyboard.press('Tab'); await page.waitForTimeout(400);
  for (const [x,y,row] of [[1021,610,'Actual/360'],[1021,787,'первочередный']]) {
    await page.mouse.click(x,y); await page.waitForTimeout(3000); await shot('t6-lookup-'+row.slice(0,4));
    await page.locator('vaadin-grid-cell-content').filter({hasText:row}).first().click(); await page.waitForTimeout(500);
    await page.locator('vaadin-button').filter({hasText:/^\s*Выбрать\s*$/}).last().click(); await page.waitForTimeout(1200);
  }
  await shot('t6-done');
};
if (step==='progtab6' || step==='progtab8') {
  await openProg(); await tab1(); await tab2(); await tab3(); await tab4(); await tab6(); console.log('TABS', JSON.stringify(await tabErr()));
  await gotoTab('8. Залоговое обеспечение'); await shot('t8'); console.log('T8 body', (await body()).slice(700,1600));
}
if (step==='progsave') {
  await openProg(); await tab1(); await tab2(); await tab3(); await tab4(); await tab6();
  await gotoTab('8. Залоговое обеспечение'); await page.mouse.click(1184,288); await page.waitForTimeout(2500); await shot('t8-picker'); console.log('T8 picker cells', JSON.stringify((await cells()).slice(-12)));
  const cb = page.locator('vaadin-checkbox[aria-label="Select Row"], input[aria-label="Select Row"]'); console.log('checkbox rows', await cb.count());
  await cb.nth(1).click({force:true}).catch(async()=>{ await page.locator('vaadin-grid-cell-content').filter({hasNotText:/^\s*$/}).nth(2).click(); });
  await page.waitForTimeout(500); await page.locator('vaadin-button').filter({hasText:/^\s*Выбрать\s*$/}).last().click().catch(e=>console.log('t8 Выбрать fail')); await page.waitForTimeout(1500); await shot('t8-done');
  console.log('TABS', JSON.stringify(await tabErr()));
  await page.locator('vaadin-button').filter({hasText:/^\s*Сохранить\s*$/}).first().click(); await page.waitForTimeout(3500);
  console.log('SAVE NOTIFY', JSON.stringify(await notes()), page.url()); await shot('prog-saved');
  console.log('TABS after', JSON.stringify(await tabErr()));
}
if (step==='dec97') {
  await page.goto(BASE+'/gov-decisions/97'); await page.waitForTimeout(4000);
  await page.locator('vaadin-tab').filter({hasText:'Кредитные программы'}).first().click(); await page.waitForTimeout(1500);
  await shot('dec97-programs'); console.log('DEC97 cells', JSON.stringify((await cells()).slice(-8)));
}
if (step==='adminform') { await openProg(); await shot('form'); await page.mouse.click(1038,317); await page.waitForTimeout(2500); await shot('decpick'); console.log('CELLS', JSON.stringify((await cells()).slice(0,20))); }
if (step==='admin1') { await openProg(); await tab1().catch(async e=>{ console.log('ERR', e.message.slice(0,100)); await shot('a1-err'); console.log('BODY', (await body()).slice(0,900)); }); }
if (step==='admin2') { await openProg(); await tab1().catch(e=>console.log('t1err')); await gotoTab('2. Сумма и срок'); await page.getByRole('button',{name:'Добавить'}).nth(0).click(); await page.waitForTimeout(2000); await shot('sumdlg'); }
if (step==='progstatus') {
  await login('loan-programs'); await page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Поиск")')}).locator('input').first().fill('ПРИЁМКА 10.12').catch(()=>{}); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
  await shot('list'); console.log('LIST', JSON.stringify((await cells()).slice(0,40))); console.log('BTN', JSON.stringify(await btns()));
  await page.locator('vaadin-grid-cell-content').filter({hasText:'ПРИЁМКА 10.12'}).first().click(); await page.waitForTimeout(800); console.log('BTN sel', JSON.stringify(await btns()));
}
if (step==='progflow') {
  const sel = async () => { await login('loan-programs');  await page.locator('vaadin-grid-cell-content').filter({hasText:'ПРИЁМКА-А1 программа'}).first().click(); await page.waitForTimeout(800); };
  const stat = async () => (await cells()).slice(8,16).filter(x=>/Черновик|Действует|согласован|Отклон|Закрыт/i.test(x));
  await sel(); await page.locator('vaadin-button').filter({hasText:/^\s*Отправить на согласование\s*$/}).click(); await page.waitForTimeout(2000);
  console.log('DLG', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(e=>e.innerText.replace(/\n+/g,' / ')))));
  await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last().click().catch(()=>{}); await page.waitForTimeout(2500); console.log('NOTIFY', JSON.stringify(await notes()));
  await sel(); console.log('STAT', JSON.stringify(await stat()), 'BTN', JSON.stringify(await btns())); await shot('sent');
}
if (step==='progflow2') {
  await login('loan-programs');  await page.locator('vaadin-grid-cell-content').filter({hasText:'ПРИЁМКА-А1 программа'}).first().click(); await page.waitForTimeout(800);
  console.log('BTN', JSON.stringify(await btns()));
  const ap = page.locator('vaadin-button').filter({hasText:/^\s*(Одобрить|Утвердить|Согласовать|Активировать)\s*$/}).first();
  if (await ap.count()) { console.log('press', await ap.innerText()); await ap.click(); await page.waitForTimeout(2000); console.log('DLG', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(e=>e.innerText.replace(/\n+/g,' / '))))); await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last().click().catch(()=>{}); await page.waitForTimeout(2500); console.log('NOTIFY', JSON.stringify(await notes())); }
  
  console.log('CELLS', JSON.stringify((await cells()).filter((c,i,a)=>/А1 программа/.test(c)).length), JSON.stringify((await cells()).slice(0,30))); await shot('approved');
}
if(step==='a1range'){ await openProg(); await tab1(); await gotoTab('2. Сумма и срок'); await page.mouse.click(695,279); await page.waitForTimeout(1200); console.log('OPTS',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-select-item,vaadin-combo-box-item')].map(e=>e.innerText.trim())))); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(1000); await shot('range1'); console.log((await body()).slice(0,1200)); }

const tab2r = async () => {
  await gotoTab('2. Сумма и срок');
  await page.mouse.click(695,279); await page.waitForTimeout(800); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
  await page.mouse.click(1504,279); await page.waitForTimeout(800); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(1000);
  await shot('range2');
};
if (step==='a1save') {
  await openProg(); await tab1(); await tab2r(); 
  console.log((await page.evaluate(()=>[...document.querySelectorAll('vaadin-big-decimal-field,vaadin-integer-field,vaadin-number-field,vaadin-text-field')].filter(e=>e.offsetParent).map(e=>e.localName+':'+e.label+'@'+Math.round(e.getBoundingClientRect().x)+','+Math.round(e.getBoundingClientRect().y)))).join('\n'));
}

const fillr = async()=>{ for (const [x,v] of [[500,'500000'],[880,'5000000'],[1300,'12'],[1680,'60']]) { await page.mouse.click(x,397); await page.keyboard.type(v); await page.keyboard.press('Tab'); await page.waitForTimeout(300);} await shot('range3'); };
if (step==='a1full') {
  await openProg(); await tab1(); await tab2r(); await fillr(); await tab3(); await tab4(); await tab6();
  console.log('TABS', JSON.stringify(await tabErr()));
  await gotoTab('8. Залоговое обеспечение'); await page.mouse.click(1184,288); await page.waitForTimeout(2500); await shot('t8-picker'); console.log('T8 picker cells', JSON.stringify((await cells()).slice(-12)));
}

if (step==='a1save2') {
  await openProg(); await tab1(); await tab2r(); await fillr(); await tab3(); await tab4(); await tab6();
  await gotoTab('8. Залоговое обеспечение'); await page.mouse.click(1184,288); await page.waitForTimeout(2500);
  await page.mouse.click(494,771); await page.waitForTimeout(500); await page.locator('vaadin-button').filter({hasText:/^\s*Выбрать\s*$/}).last().click(); await page.waitForTimeout(1500); await shot('t8-done');
  console.log('TABS', JSON.stringify(await tabErr()));
  await page.locator('vaadin-button').filter({hasText:/^\s*Сохранить\s*$/}).first().click(); await page.waitForTimeout(3500);
  console.log('SAVE NOTIFY', JSON.stringify(await notes()), page.url()); await shot('prog-saved');
}
await ctx.close();

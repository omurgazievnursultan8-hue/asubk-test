// Item 3: send decision 97 for approval, inspect, withdraw. Usage: node ... [send|inspect|withdraw|history]
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const mode = process.argv[2] || 'send';
const ctx = await chromium.launchPersistentContext('.auth/profile-pr-admin', { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080} });
const page = ctx.pages()[0] || await ctx.newPage();
const shot = n => page.screenshot({ path:`.auth/priemka/gr-03-${n}.png` });
const notes = () => page.evaluate(() => [...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText));
const btns = () => page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&!b.closest('[slot=drawer]')&&(b.innerText||'').trim()).map(b=>b.innerText.trim()+(b.hasAttribute('disabled')?'[off]':'')));
const fields = () => page.evaluate(() => [...document.querySelectorAll('vaadin-text-field,vaadin-text-area,vaadin-date-picker,jmix-value-picker,vaadin-combo-box')].filter(e=>e.offsetParent).map(e=>`${e.label}|ro=${!!e.readonly}|dis=${!!e.disabled}|${e.value}`));
const cells = () => page.evaluate(() => [...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean));
const dlg = () => page.evaluate(() => [...document.querySelectorAll('vaadin-dialog-overlay, vaadin-confirm-dialog-overlay')].map(e=>e.innerText).join(' || ').replace(/\n+/g,' / '));
await page.goto(BASE+'gov-decisions',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
if (new URL(page.url()).pathname.startsWith('/login')) { await page.fill('input[name=username]','pr-admin'); await page.fill('input[name=password]','Priemka-2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); await page.goto(BASE+'gov-decisions',{waitUntil:'networkidle'}); await page.waitForTimeout(3000); }
const select97 = async () => {
  await page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Поиск")')}).locator('input').first().fill('ПРИЁМКА 10.12'); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
  await page.locator('vaadin-grid-cell-content').filter({hasText:'ПРИЁМКА 10.12'}).first().click(); await page.waitForTimeout(1000);
};
const row = async () => (await cells()).slice(9, 18).join(' | ');
const press = async (name) => { await page.locator('vaadin-button').filter({hasText:new RegExp('^\\s*'+name+'\\s*$')}).first().click(); await page.waitForTimeout(2000); };
const confirmFlow = async (tag) => {
  console.log(tag, 'NOTIFY', JSON.stringify(await notes())); console.log(tag, 'DIALOG:', await dlg());
  console.log(tag, 'DIALOG fields', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-text-area,vaadin-text-field')].filter(e=>e.offsetParent).map(e=>e.label+'|req='+!!e.required))));
  console.log(tag, 'DIALOG btns', JSON.stringify(await btns()));
  await shot(tag+'-dialog');
};

if (mode==='send') {
  await select97(); console.log('ROW before', await row()); console.log('BTN before', JSON.stringify(await btns()));
  await press('Отправить'); await confirmFlow('send');
}
if (mode==='sendok') {
  await select97();
  await press('Отправить');
  // confirm: click OK/Да/Отправить in the dialog
  const ok = page.locator('vaadin-confirm-dialog-overlay vaadin-button, vaadin-dialog-overlay vaadin-button').filter({hasText:/^\s*(OK|Да|Отправить|Подтвердить)\s*$/}).first();
  await ok.click({timeout:5000}).catch(e=>console.log('confirm click fail')); await page.waitForTimeout(2500);
  console.log('NOTIFY', JSON.stringify(await notes())); await shot('sent');
  await select97(); console.log('ROW after send', await row()); console.log('BTN after send', JSON.stringify(await btns())); await shot('list-after-send');
}
if (mode==='inspect') {
  await select97(); console.log('ROW', await row()); console.log('BTN list', JSON.stringify(await btns()));
  // via Просмотр
  const view = page.locator('vaadin-button').filter({hasText:/^\s*Просмотр\s*$/}).first();
  if (await view.count()) { await view.click(); await page.waitForTimeout(3000); console.log('VIEW url', page.url()); console.log('VIEW fields', JSON.stringify(await fields())); console.log('VIEW btn', JSON.stringify(await btns())); await shot('view');
    await page.locator('vaadin-tab').filter({hasText:'Документы'}).click(); await page.waitForTimeout(1500); console.log('VIEW docs btn', JSON.stringify(await btns())); await shot('view-docs'); }
  await page.goto(BASE+'gov-decisions/97',{waitUntil:'networkidle'}); await page.waitForTimeout(3500);
  console.log('DIRECT url', page.url()); console.log('DIRECT fields', JSON.stringify(await fields())); console.log('DIRECT btn', JSON.stringify(await btns())); await shot('direct');
  const name = page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Наименование")')}).locator('input').first();
  const typed = await name.fill('ПРИЁМКА 10.12 №1 Постановление X',{timeout:3000}).then(()=>true).catch(()=>false);
  console.log('typed into Наименование:', typed, '| value now:', await name.inputValue().catch(()=>'?')); await shot('direct-typed');
  await page.locator('vaadin-tab').filter({hasText:'Документы'}).click(); await page.waitForTimeout(1500); console.log('DIRECT docs btn', JSON.stringify(await btns()));
  await page.locator('vaadin-grid-cell-content').filter({hasText:'Приложение-ПР'}).first().click().catch(()=>{}); await page.waitForTimeout(800); console.log('DIRECT docs btn (row selected)', JSON.stringify(await btns())); await shot('direct-docs');
  await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{}); await page.waitForTimeout(1500);
  console.log('after cancel', page.url());
}
if (mode==='withdraw') {
  await select97(); console.log('ROW before', await row());
  await press('Отозвать'); await confirmFlow('withdraw');
}
if (mode==='withdrawok') {
  await select97(); await press('Отозвать');
  const ok = page.locator('vaadin-confirm-dialog-overlay vaadin-button, vaadin-dialog-overlay vaadin-button').filter({hasText:/^\s*(OK|Да|Отозвать|Подтвердить)\s*$/}).first();
  await ok.click({timeout:5000}).catch(e=>console.log('confirm click fail')); await page.waitForTimeout(2500);
  console.log('NOTIFY', JSON.stringify(await notes())); await shot('withdrawn');
  await select97(); console.log('ROW after', await row()); console.log('BTN after', JSON.stringify(await btns())); await shot('list-after-withdraw');
  await page.locator('vaadin-button').filter({hasText:/^\s*Изменить\s*$/}).first().click().catch(()=>console.log('no Изменить')); await page.waitForTimeout(3000);
  console.log('EDIT fields', JSON.stringify(await fields())); console.log('EDIT btn', JSON.stringify(await btns())); await shot('edit-after-withdraw');
  await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{});
}
if (mode==='editcheck') {
  await select97(); console.log('ROW', await row()); console.log('BTN', JSON.stringify(await btns())); await shot('list-after-withdraw');
  await page.locator('vaadin-button').filter({hasText:/^\s*Изменить\s*$/}).first().click(); await page.waitForTimeout(3000);
  console.log('EDIT url', page.url()); console.log('EDIT fields', JSON.stringify(await fields())); console.log('EDIT btn', JSON.stringify(await btns())); await shot('edit-after-withdraw');
  await page.locator('vaadin-tab').filter({hasText:'Документы'}).click(); await page.waitForTimeout(1500); console.log('EDIT docs btn', JSON.stringify(await btns()));
  await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{});
}
if (mode==='history') {
  await page.goto(BASE+'gov-decisions/97',{waitUntil:'networkidle'}); await page.waitForTimeout(3500);
  await page.locator('vaadin-tab').filter({hasText:'История'}).click(); await page.waitForTimeout(2000);
  console.log('HISTORY', JSON.stringify(await cells())); await shot('history');
  await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{});
}
await ctx.close();

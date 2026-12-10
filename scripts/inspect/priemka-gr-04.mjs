// Item 4. Usage: node ... <step>   steps: send | caveat | caveat-check | return-empty | return-remark | see | fix | resend
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const step = process.argv[2];
const USER = ['return-empty','return-remark'].includes(step) ? 'pr-glavnyy' : 'pr-admin';
const ctx = await chromium.launchPersistentContext('.auth/profile-'+USER, { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080} });
const page = ctx.pages()[0] || await ctx.newPage();
const shot = n => page.screenshot({ path:`.auth/priemka/gr-04-${n}.png` });
const notes = () => page.evaluate(() => [...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText));
const btns = () => page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&!b.closest('[slot=drawer]')&&(b.innerText||'').trim()).map(b=>b.innerText.trim()+(b.hasAttribute('disabled')?'[off]':'')));
const fields = () => page.evaluate(() => [...document.querySelectorAll('vaadin-text-field,vaadin-text-area,vaadin-date-picker,jmix-value-picker,vaadin-combo-box')].filter(e=>e.offsetParent).map(e=>`${e.label}|req=${!!e.required}|ro=${!!e.readonly}|${e.value}|${e.invalid?'INVALID '+(e.errorMessage||''):''}`));
const cells = () => page.evaluate(() => [...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean));
const login = async () => {
  await page.goto(BASE+'gov-decisions',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
  if (new URL(page.url()).pathname.startsWith('/login')) { await page.fill('input[name=username]',USER); await page.fill('input[name=password]','Priemka-2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); await page.goto(BASE+'gov-decisions',{waitUntil:'networkidle'}); await page.waitForTimeout(3000); }
};
const select97 = async () => {
  await page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Поиск")')}).locator('input').first().fill('ПРИЁМКА 10.12'); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
  await page.locator('vaadin-grid-cell-content').filter({hasText:'ПРИЁМКА 10.12'}).first().click(); await page.waitForTimeout(1000);
};
const row = async () => (await cells()).slice(9, 18).join(' | ');
const press = async (name) => { await page.locator('vaadin-button').filter({hasText:new RegExp('^\\s*'+name+'\\s*$')}).first().click(); await page.waitForTimeout(2000); };
const cancel = () => page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{});
const docsTab = async () => { await page.locator('vaadin-tab').filter({hasText:'Документы'}).click(); await page.waitForTimeout(1500); };
await login();
console.log('USER', USER);

if (step==='send') { await select97(); console.log('ROW before', await row()); await press('Отправить'); console.log('NOTIFY', JSON.stringify(await notes())); await shot('sent'); await select97(); console.log('ROW after', await row(), JSON.stringify(await btns())); }

if (step==='caveat') {
  await select97(); await page.locator('vaadin-button').filter({hasText:/^\s*Просмотр\s*$/}).first().click(); await page.waitForTimeout(3000);
  console.log('URL', page.url()); await docsTab();
  await page.locator('vaadin-grid-cell-content').filter({hasText:'Приложение-ПР'}).first().click(); await page.waitForTimeout(800);
  console.log('BTN', JSON.stringify(await btns())); await shot('caveat-selected');
  await press('Сделать основным');
  console.log('NOTIFY', JSON.stringify(await notes())); console.log('GRID after', JSON.stringify((await cells()).slice(7))); await shot('caveat-pressed');
  console.log('dialogs', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(e=>e.innerText))));
  await cancel(); await page.waitForTimeout(1500);
}
if (step==='caveat-check') {
  await page.goto(BASE+'gov-decisions/97',{waitUntil:'networkidle'}); await page.waitForTimeout(3500); await docsTab();
  console.log('URL', page.url()); console.log('GRID', JSON.stringify((await cells()).slice(7))); await shot('caveat-reopened');
  if (process.env.RESTORE) { await page.locator('vaadin-grid-cell-content').filter({hasText:'Постановление-ПР'}).first().click(); await page.waitForTimeout(500); await press('Сделать основным'); console.log('RESTORE', JSON.stringify((await cells()).slice(7)), JSON.stringify(await notes())); }
  await cancel();
}
if (step==='return-empty' || step==='return-remark') {
  await select97(); console.log('ROW before', await row()); console.log('BTN', JSON.stringify(await btns()));
  await press('Вернуть на доработку');
  console.log('NOTIFY0', JSON.stringify(await notes()));
  console.log('DIALOG', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(e=>e.innerText.replace(/\n+/g,' / ')))));
  console.log('DLG fields', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay vaadin-text-area, vaadin-dialog-overlay vaadin-text-field, vaadin-text-area, vaadin-text-field')].filter(e=>e.offsetParent&&e.label!=='Поиск').map(e=>e.label+'|req='+!!e.required))));
  await shot(step+'-dialog');
  const ta = page.locator('vaadin-text-area').filter({has:page.locator('label')}).last();
  if (step==='return-remark') { const inp = page.locator('textarea:visible').last(); await inp.fill('Уточнить наименование: указать орган').catch(e=>console.log('fill fail', e.message.slice(0,80))); await page.waitForTimeout(500); await shot('return-remark-filled'); }
  const ok = page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last();
  console.log('confirm btn found', await ok.count(), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay vaadin-button, vaadin-confirm-dialog-overlay vaadin-button')].map(b=>b.innerText.trim()+(b.hasAttribute('disabled')?'[off]':'')))));
  await ok.click({timeout:4000}).catch(e=>console.log('confirm click fail')); await page.waitForTimeout(2500);
  console.log('NOTIFY1', JSON.stringify(await notes())); await shot(step+'-after');
  console.log('INVALID', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('[invalid]')].map(e=>(e.label||e.localName)+': '+(e.errorMessage||'')))));
  if (step==='return-empty') { await shot('return-empty-afterOK'); console.log('dialog still open?', await page.locator('textarea:visible').count()); await cancel(); }
  await select97().catch(()=>{}); console.log('ROW after', await row(), JSON.stringify(await btns()));
}
if (step==='see') {
  await select97(); console.log('LIST row', await row(), '| HEADERS', JSON.stringify((await cells()).slice(0,9))); console.log('BTN', JSON.stringify(await btns())); await shot('see-list');
  await page.goto(BASE+'gov-decisions/97',{waitUntil:'networkidle'}); await page.waitForTimeout(3500);
  console.log('CARD url', page.url()); console.log('CARD fields', JSON.stringify(await fields())); await shot('see-card');
  await page.locator('vaadin-tab').filter({hasText:'История'}).click(); await page.waitForTimeout(2000); console.log('HISTORY', JSON.stringify((await cells()).slice(-20))); await shot('see-history');
  await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{}); await page.waitForTimeout(1500);
  // bell
  await page.locator('vaadin-button').filter({hasText:'Уведомления'}).first().click().catch(()=>console.log('bell click fail')); await page.waitForTimeout(2500); await shot('see-bell');
  console.log('BELL', JSON.stringify(await page.evaluate(()=>(document.querySelector('vaadin-popover-overlay, vaadin-dialog-overlay, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / ').slice(0,900))));
  console.log('BELL overlay', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-popover-overlay,vaadin-dialog-overlay,vaadin-context-menu-overlay')].map(e=>e.innerText.replace(/\n+/g,' / ').slice(0,900)))));
}
if (step==='bell') {
  await page.mouse.click(1603,27); await page.waitForTimeout(2500); await shot('see-bell');
  console.log('BELL', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-popover-overlay,vaadin-dialog-overlay,vaadin-context-menu-overlay,[role=dialog],[role=menu]')].map(e=>e.innerText.replace(/\n+/g,' / ').slice(0,1500)))));
}
if (step==='fix') {
  await select97(); console.log('BTN', JSON.stringify(await btns())); await press('Изменить'); console.log('URL', page.url()); console.log('FIELDS', JSON.stringify(await fields())); await shot('fix-edit');
  await page.mouse.click(774, 273); await page.waitForTimeout(3000); await shot('fix-organ-picker');
  console.log('ORGAN picker cells', JSON.stringify((await cells()).slice(0,20)));
  console.log('picker btns', JSON.stringify(await btns()));
  if (process.env.GO) {
    await page.locator('vaadin-grid-cell-content').filter({hasNotText:/^\s*$/}).first().click({timeout:5000}).catch(e=>console.log('row click fail'));
    await page.waitForTimeout(800);
    await page.getByRole('button',{name:'Выбрать'}).first().click({timeout:4000}).catch(e=>console.log('Выбрать fail'));
    await page.waitForTimeout(1200);
    const sn = page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Краткое наименование")')}).locator('input').first();
    const v = await sn.inputValue(); await sn.fill(v + ' (исправлено)');
    console.log('FIELDS before OK', JSON.stringify(await fields())); await shot('fix-filled');
    await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last().click(); await page.waitForTimeout(3000);
    console.log('saved NOTIFY', JSON.stringify(await notes()), page.url()); await shot('fix-saved');
  } else await cancel();
}
if (step==='resend') {
  await select97(); console.log('ROW', await row(), JSON.stringify(await btns()));
  await press('Отправить'); console.log('NOTIFY', JSON.stringify(await notes())); await select97(); console.log('ROW after', await row(), JSON.stringify(await btns())); await shot('resent');
}
await ctx.close();

// Item 5. Usage: node ... <step>  steps: approve | form | create | tab
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const step = process.argv[2];
const USER = step==='approve' ? 'pr-glavnyy' : 'pr-admin';
const ctx = await chromium.launchPersistentContext('.auth/profile-'+USER, { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080} });
const page = ctx.pages()[0] || await ctx.newPage();
const shot = n => page.screenshot({ path:`.auth/priemka/gr-05-${n}.png` });
const notes = () => page.evaluate(() => [...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText));
const btns = () => page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&!b.closest('[slot=drawer]')&&(b.innerText||'').trim()).map(b=>b.innerText.trim()+(b.hasAttribute('disabled')?'[off]':'')));
const fields = () => page.evaluate(() => [...document.querySelectorAll('vaadin-text-field,vaadin-text-area,vaadin-date-picker,jmix-value-picker,vaadin-combo-box,vaadin-select,vaadin-big-decimal-field,vaadin-integer-field,vaadin-number-field,vaadin-checkbox,vaadin-multi-select-combo-box')].filter(e=>e.offsetParent).map(e=>`${e.localName.replace('vaadin-','')}|${e.label}|req=${!!e.required}|ro=${!!e.readonly}|${e.value??e.checked}${e.invalid?'|INVALID '+(e.errorMessage||''):''}`));
const cells = () => page.evaluate(() => [...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean));
const login = async (route) => {
  await page.goto(BASE+route,{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
  if (new URL(page.url()).pathname.startsWith('/login')) { await page.fill('input[name=username]',USER); await page.fill('input[name=password]','Priemka-2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); await page.goto(BASE+route,{waitUntil:'networkidle'}); await page.waitForTimeout(3000); }
};
const select97 = async () => {
  await page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Поиск")')}).locator('input').first().fill('ПРИЁМКА 10.12'); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
  await page.locator('vaadin-grid-cell-content').filter({hasText:'ПРИЁМКА 10.12'}).first().click(); await page.waitForTimeout(1000);
};
const cancel = () => page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{});
console.log('USER', USER);

if (step==='approve') {
  await login('gov-decisions'); await select97();
  console.log('ROW before', (await cells()).slice(9,18).join(' | ')); console.log('BTN', JSON.stringify(await btns()));
  await page.locator('vaadin-button').filter({hasText:/^\s*Одобрить\s*$/}).first().click(); await page.waitForTimeout(1500);
  console.log('NOTIFY0', JSON.stringify(await notes()), 'textareas', await page.locator('textarea:visible').count(), 'btns', JSON.stringify(await btns())); await shot('approve-click');
  await page.waitForTimeout(1500);
  await select97(); console.log('ROW after', (await cells()).slice(9,18).join(' | ')); console.log('BTN after', JSON.stringify(await btns())); await shot('approved');
}
if (step==='form') {
  await login('loan-programs');
  await page.locator('vaadin-button').filter({hasText:/^\s*Создать\s*$/}).first().click(); await page.waitForTimeout(3500);
  console.log('URL', page.url()); console.log('FIELDS\n'+(await fields()).join('\n')); console.log('BTN', JSON.stringify(await btns())); await shot('form');
  console.log('TABS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-tab')].map(e=>e.innerText.trim()))));
}
const openForm = async () => { await login('loan-programs'); await page.locator('vaadin-button').filter({hasText:/^\s*Создать\s*$/}).first().click(); await page.waitForTimeout(3500); };
if (step==='probe') {
  await openForm();
  const dotsAt = {'Решение правительства':[1038,317],'Отрасль':[648,753],'Ответственные сотрудники':[1802,812],'Список заявителей (физ.)':[1802,535]};
  for (const [k,[x,y]] of Object.entries(dotsAt)) {
    await page.mouse.click(x,y); await page.waitForTimeout(2500);
    console.log('PICKER', k, 'notify', JSON.stringify(await notes()), 'cells', JSON.stringify((await cells()).slice(0,14)), 'btns', JSON.stringify((await btns()).slice(0,6)));
    await shot('probe-'+k.slice(0,6));
    await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{}); await page.waitForTimeout(800);
    if (page.url().includes('loan-programs/new')===false) { console.log('left form!', page.url()); break; }
  }
  for (const [k,[x,y]] of Object.entries({'Назначение кредита':[523,535],'Источник финансирования':[897,535],'Вид кредита':[897,644],'Валюта':[897,753]})) {
    await page.mouse.click(x,y); await page.waitForTimeout(1500);
    console.log('COMBO', k, JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(e=>e.innerText.trim()).slice(0,10))), JSON.stringify(await notes()));
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  }
}
if (step==='trysave') {
  await openForm();
  await page.locator('input').nth(0).fill('ПРИЁМКА 10.12 программа по №1').catch(()=>{});
  console.log('name filled:', await page.evaluate(()=>[...document.querySelectorAll('input')].filter(i=>i.offsetParent).slice(0,3).map(i=>i.value)));
  await page.mouse.click(897,753); await page.waitForTimeout(1200); await page.locator('vaadin-combo-box-item').filter({hasText:'KGS'}).first().click().catch(()=>{}); await page.waitForTimeout(500);
  await page.locator('vaadin-date-picker input').first().fill('10.12.2026').catch(()=>{}); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  await shot('trysave-filled');
  await page.locator('vaadin-button').filter({hasText:/^\s*Сохранить\s*$/}).first().click(); await page.waitForTimeout(2500);
  console.log('NOTIFY', JSON.stringify(await notes())); console.log('URL', page.url());
  console.log('TABS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-tab')].map(e=>e.innerText.trim().replace(/\n/g,' ')))));
  console.log('INVALID labels', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('[invalid]')].filter(e=>e.offsetParent).map(e=>{const fi=e.closest('vaadin-form-item'); return (fi?.innerText||e.label||'').split('\n')[0]+': '+(e.errorMessage||'');}))));
  await shot('trysave-result'); await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{});
}
if (step==='tab') {
  await login('gov-decisions'); await select97(); await page.locator('vaadin-button').filter({hasText:/^\s*Просмотр\s*$/}).first().click(); await page.waitForTimeout(3000);
  await page.locator('vaadin-tab').filter({hasText:'Кредитные программы'}).click(); await page.waitForTimeout(2000);
  console.log('URL', page.url()); console.log('TAB cells', JSON.stringify(await cells())); console.log('BTN', JSON.stringify(await btns())); console.log('TEXT', await page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / ').slice(300,900)));
  await shot('decision-programs-tab'); await cancel();
}
await ctx.close();

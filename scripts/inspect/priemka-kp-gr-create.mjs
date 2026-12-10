// Acceptance «Госрешение» item 1 (step arg: form | fill | list). Usage: node ... [form|fill]
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const mode = process.argv[2] || 'form';
const ctx = await chromium.launchPersistentContext('.auth/profile-kp-pr-kp-admin', { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080}});
const page = ctx.pages()[0] || await ctx.newPage();
const shot = n => page.screenshot({ path:`.auth/priemka-kp/gr-${n}.png` });
await page.goto(BASE, { waitUntil:'networkidle' });
console.log('start url', page.url()); if (new URL(page.url()).pathname.startsWith('/login')) { await page.fill('input[name=username]','pr-kp-admin'); await page.fill('input[name=password]','Priemka-2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); }
if (mode==='check') {
  await page.goto(BASE+'gov-decisions',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
  const sb = page.locator('vaadin-text-field').filter({has:page.locator('label:text-is("Поиск")')}).locator('input').first(); await sb.fill('ПРИЁМКА 10.12'); await page.keyboard.press('Enter'); await page.waitForTimeout(3000);
  await shot('found');
  console.log('ROWS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim()).filter(Boolean))));
  await page.locator('vaadin-grid-cell-content').filter({hasText:'ПРИЁМКА 10.12'}).first().click(); await page.waitForTimeout(1000);
  await page.getByRole('button',{name:'Изменить'}).first().click(); await page.waitForTimeout(3500);
  console.log('EDIT url', page.url()); await shot('edit');
  console.log(await page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field,vaadin-text-area,vaadin-date-picker,jmix-value-picker')].filter(e=>e.offsetParent).map(e=>`${e.localName}|${e.label}|ro=${!!e.readonly}|dis=${!!e.disabled}|val=${e.value}`).join('\n')));
  console.log('TEXT', await page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / ').slice(0,900)));
  console.log('BTN', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&(b.innerText||'').trim()).map(b=>b.innerText.trim()+(b.hasAttribute('disabled')?'[off]':'')))));
  await page.locator('vaadin-tab').filter({hasText:'Документы'}).click().catch(()=>{}); await page.waitForTimeout(1000); await shot('edit-docs');
  await page.locator('vaadin-button').filter({hasText:/Отмена/}).first().click(); await page.waitForTimeout(1500);
  await ctx.close(); process.exit(0);
}
// 1. menu
await page.waitForTimeout(3000); await page.screenshot({path:'.auth/priemka-kp/gr-home.png'}); const mi = page.locator('vaadin-app-layout [slot=drawer]').getByText('Решение правительства',{exact:true}).first(); if (!(await mi.isVisible())) await page.locator('vaadin-app-layout [slot=drawer]').getByText('Система кредитования',{exact:true}).first().click(); await mi.click(); await page.waitForTimeout(3000);
console.log('via menu ->', page.url()); await shot('list');
await page.getByRole('button',{name:'Создать'}).first().click(); await page.waitForTimeout(3500);
console.log('after Создать ->', page.url()); await shot('form');
const fields = () => page.evaluate(() => [...document.querySelectorAll('vaadin-text-field,vaadin-text-area,vaadin-combo-box,vaadin-select,vaadin-date-picker,vaadin-checkbox,vaadin-integer-field,vaadin-big-decimal-field,vaadin-multi-select-combo-box,jmix-value-picker,jmix-entity-combo-box,vaadin-upload,vaadin-radio-group')].filter(e=>e.offsetParent).map(e=>`${e.localName}|${(e.label||'').trim()}|req=${!!e.required}|ro=${!!e.readonly}|dis=${!!e.disabled}|val=${e.value??e.checked??''}`));
console.log('FIELDS\n'+(await fields()).join('\n'));
console.log('BTN', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&(b.innerText||'').trim()).map(b=>b.innerText.trim()+(b.hasAttribute('disabled')?'[off]':'')))));
if (mode==='fill') {
  const T = ''+(process.argv[3]||'Приёмка КП ГР-1')+'';
  const setText = async (label,val) => { const f=page.locator('vaadin-text-field,vaadin-text-area').filter({has:page.locator(`label:text-is("${label}")`)}).first(); if (await f.count()) { await f.locator('input,textarea').first().fill(val); return true; } return false; };
  console.log('name', await setText('Наименование',T), 'short', await setText('Краткое наименование',T), 'num', await setText('Номер решения',(process.argv[4]||'КП-1012-01')));
  // kind: value picker «...» button
  await page.mouse.click(774,196); await page.waitForTimeout(2500);
  await shot('kind-picker');
  console.log('KIND PICKER', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim()).filter(Boolean).slice(0,30))));
  await page.locator('vaadin-grid-cell-content').filter({hasText:/^\s*Постановление Кабинета Министров КР\s*$/}).first().click({timeout:8000}).catch(e=>console.log('pick fail'));
  await page.waitForTimeout(1500);
  if (await page.getByRole('button',{name:'Выбрать'}).count()) await page.getByRole('button',{name:'Выбрать'}).first().click().catch(()=>{});
  await page.waitForTimeout(1000);
  const d = page.locator('vaadin-date-picker').filter({has:page.locator('label:text-is("Дата решения")')}).first();
  await d.locator('input').fill('10.12.2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  await shot('filled');
  console.log('FILLED\n'+(await fields()).join('\n'));
  await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).first().click(); await page.waitForTimeout(3000);
  console.log('after OK ->', page.url(), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
  console.log('ERRORS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('[invalid]')].map(e=>(e.label||e.localName)+': '+(e.errorMessage||'')))));
  await shot('saved');
}
await ctx.close();

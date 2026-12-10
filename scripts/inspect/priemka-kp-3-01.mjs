// №1: create program as pr-kp-admin (own role-bypass), only "Основные данные". node ... <name> [save]
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const NAME = process.argv[2] || 'Приёмка КП программа 1';
const { ctx, page, shot } = await open(process.env.LOGIN||'pr-kp-admin');
await page.goto(BASE+'loan-programs',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
await page.getByRole('button',{name:'Создать',exact:true}).first().click(); await page.waitForTimeout(3500);
console.log('URL', page.url());
const gridTexts = () => page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay vaadin-grid-cell-content, vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean).slice(0,60));
const fi = i => page.locator('vaadin-form-item').nth(i);
async function pickValue(i,rowText,tag) {
  await fi(i).locator('jmix-value-picker-button').first().click(); await page.waitForTimeout(2500);
  console.log('PICKER',tag, JSON.stringify((await gridTexts()).slice(0,24)));
  await shot('3-01-picker-'+tag);
  if (rowText) { for (let k=0;k<6;k++){ if (await page.locator('vaadin-grid-cell-content').filter({hasText:rowText}).count()) break; await page.locator('vaadin-dialog-overlay vaadin-button[aria-label*="ледующ"], vaadin-dialog-overlay vaadin-button[title*="ледующ"]').first().click().catch(async()=>{ await page.mouse.click(1415,321); }); await page.waitForTimeout(1800); } }
  const row = rowText ? page.locator('vaadin-dialog-overlay vaadin-grid-cell-content, vaadin-grid-cell-content').filter({hasText:rowText}).first() : page.locator('vaadin-grid-cell-content').nth(4);
  await row.click({timeout:8000}).catch(e=>console.log('row click fail',tag)); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Выбрать'}).first().click({timeout:5000}).catch(e=>console.log('choose fail',tag)); await page.waitForTimeout(1500);
}
async function multiPick(i,text,tag) {
  await fi(i).locator('jmix-value-picker-button').first().click(); await page.waitForTimeout(2000);
  await page.mouse.click(865,387); await page.waitForTimeout(800);
  if (text) await page.keyboard.type(text,{delay:60});
  await page.waitForTimeout(1200); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
  await shot('3-02-multi-'+tag); await page.getByText('Выбор значения',{exact:true}).first().click(); await page.waitForTimeout(600);
  await page.getByRole('button',{name:'Добавить'}).last().click(); await page.waitForTimeout(1000);
  await shot('3-02-multi2-'+tag);
  await page.getByRole('button',{name:'Выбрать'}).last().click(); await page.waitForTimeout(1200);
}
async function combo(i,item,tag) {
  await fi(i).locator('input').first().click(); await page.waitForTimeout(1200);
  const sel='vaadin-multi-select-combo-box-item:visible, vaadin-combo-box-item:visible';
  const items = await page.evaluate((s)=>[...document.querySelectorAll(s.replace(/:visible/g,''))].filter(e=>e.offsetParent).map(e=>e.innerText.trim()), sel);
  console.log('COMBO',tag, JSON.stringify(items.slice(0,12)));
  const it = item ? page.locator(sel).filter({hasText:item}).first() : page.locator(sel).first();
  await it.click({timeout:5000}).catch(e=>console.log('item fail',tag)); await page.waitForTimeout(500);
  await page.keyboard.press('Escape'); await page.waitForTimeout(600);
}
await fi(0).locator('input').fill(NAME);
await fi(2).locator('textarea').fill('Приёмка КП: программа для приёмки');
await pickValue(1,'Приёмка КП ГР-1','gov');
console.log('GOVPICK statuses', JSON.stringify([...new Set((await gridTexts()).filter(c=>/^(Действует|Черновик|На рассмотрении|Закрыт|Отклонён)/.test(c)))]));
await combo(3,null,'purpose');
await combo(9,null,'source');
await fi(4).locator('input').fill('10.12.2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
await combo(10,null,'kind');
await pickValue(6,'Машиностроение','industry');
await fi(11).locator('input').first().click(); await page.waitForTimeout(1000);
console.log('CURRENCY', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(e=>e.innerText.trim()))));
await page.keyboard.type('KGS',{delay:60}); await page.waitForTimeout(800); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
await multiPick(17,'ТЕМИРЛАН','employees');
await fi(15).locator('jmix-value-picker-button').first().click(); await page.waitForTimeout(2500);
console.log('APPLICANT PICKER', JSON.stringify((await gridTexts()).slice(0,30)));
await shot('3-01-applicant-picker');
await page.locator('vaadin-grid-cell-content').nth(4).click({force:true}).catch(()=>{}); await page.waitForTimeout(500);
await page.getByRole('button',{name:'Выбрать'}).last().click().catch(()=>console.log('applicant choose fail')); await page.waitForTimeout(1500);
console.log('APPLICANT VALUE', await fi(15).innerText());
await shot('3-01-filled');
console.log('ERR', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('[invalid]')].map(e=>(e.localName)+': '+(e.errorMessage||'')))));
console.log('TABS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-tab')].map(t=>t.innerText.trim().replace(/\n/g,' ')))));
if (process.argv[3]==='save') {
  await page.locator('vaadin-button').filter({hasText:/^\s*Сохранить и закрыть\s*$/}).first().click(); await page.waitForTimeout(3500);
  console.log('after save', page.url(), JSON.stringify(await notes(page)));
  await shot('3-01-saved');
}
await ctx.close();

// №2: льгота только по основной сумме + ежеквартально + документы (юр. лицо, обязательные). node ... <id>
import { open, BASE, cells, notes } from './priemka-kp-lib.mjs';
const [id] = process.argv.slice(2);
const { ctx, page, shot } = await open('pr-kp-admin');
page.setDefaultTimeout(8000);
await page.goto(BASE + 'loan-programs/' + id, { waitUntil: 'networkidle' }); await page.waitForTimeout(3000);
await page.getByRole('button', { name: 'Изменить', exact: true }).click().catch(() => {}); await page.waitForTimeout(2500);
// вкладка 5 льгота
await page.locator('vaadin-tab').nth(4).click(); await page.waitForTimeout(1200);
await page.locator('#useGracePeriodForBaseAmountField input').first().check({force:true}); await page.waitForTimeout(1200);
const g = await page.evaluate(() => [...document.querySelectorAll('vaadin-checkbox,vaadin-integer-field,vaadin-big-decimal-field,vaadin-select')].filter(e => e.offsetParent).map(e => e.localName + '#' + e.id + ' ' + (e.checked ?? e.value ?? '') + (e.invalid ? ' INVALID' : '')));
console.log('GRACE', JSON.stringify(g)); await shot('3-04-grace');
await page.mouse.click(710, 328); await page.waitForTimeout(1000);
await shot('3-04-grace-open'); console.log('GRACE type items', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-select-item')].filter(e => e.offsetParent).map(e => e.innerText.trim()))));
await page.mouse.click(432, 366); await page.waitForTimeout(1200); await page.mouse.click(710, 412); await page.waitForTimeout(1000); await shot('3-04-grace-dur'); await page.mouse.click(432, 492); await page.waitForTimeout(1000); await page.mouse.click(1500, 800); await page.waitForTimeout(500);
console.log('GRACE after', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-checkbox,vaadin-integer-field,vaadin-big-decimal-field,vaadin-select')].filter(e => e.offsetParent).map(e => e.localName + '#' + e.id + ' ' + (e.checked ?? e.value ?? '') + (e.invalid ? ' INVALID' : '')))));
await shot('3-04-grace2');
// вкладка 6 платежи
await page.locator('vaadin-tab').nth(5).click({force:true}); await page.waitForTimeout(1200);
await page.locator('#paymentPeriodicityField').scrollIntoViewIfNeeded().catch(()=>{}); await shot('3-04-before-pay'); await page.locator('#paymentPeriodicityField').click(); await page.waitForTimeout(1000);
const items = await page.evaluate(() => [...document.querySelectorAll('vaadin-select-item')].filter(e => e.offsetParent).map(e => e.innerText.trim()));
console.log('PERIODICITY items', JSON.stringify(items));
await page.locator('vaadin-select-item').filter({ hasText: /^\s*Ежеквартально\s*$/ }).first().click(); await page.waitForTimeout(800);
console.log('PERIODICITY now', await page.evaluate(() => document.getElementById('paymentPeriodicityField').innerText.replace(/\s+/g, ' ')));
await shot('3-04-pay');
// вкладка 7 документы: юр лицо, обязательные
await page.locator('vaadin-tab').nth(6).click({force:true}); await page.waitForTimeout(1200);
await page.getByRole('button', { name: 'Добавить' }).first().click(); await page.waitForTimeout(2500);
console.log('DOC dlg', JSON.stringify((await cells(page)).slice(0, 30))); await shot('3-04-doc-dlg');
for (const nm of ['Выписка из банка', 'Документы на залог']) { const bb = await page.locator('vaadin-grid-cell-content').filter({ hasText: new RegExp('^\\s*' + nm + '\\s*$') }).last().boundingBox(); await page.mouse.click(494, bb.y + bb.height / 2); await page.waitForTimeout(400); }
await page.locator('vaadin-button').filter({ hasText: /^\s*Выбрать\s*$/ }).last().click().catch(() => console.log('doc choose fail')); await page.waitForTimeout(1500);
await shot('3-04-docs');
console.log('DOCS cells', JSON.stringify((await cells(page)).slice(0, 30)));
await page.locator('vaadin-button').filter({ hasText: /^\s*Сохранить\s*$/ }).last().click(); await page.waitForTimeout(3000);
console.log('SAVE', JSON.stringify(await notes(page)));
await shot('3-04-saved');
await ctx.close();

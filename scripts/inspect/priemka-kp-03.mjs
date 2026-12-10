// №2 tab 2 (amount/term) in edit mode of program <id> as pr-kp-admin. node ... <id>
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const id = process.argv[2] || '47';
const { ctx, page, shot } = await open(process.env.LOGIN||'pr-kp-admin');
await page.goto(BASE + 'loan-programs/' + id, { waitUntil: 'networkidle' }); await page.waitForTimeout(3500);
await page.locator('vaadin-tab').nth(1).click(); await page.waitForTimeout(1500);
await page.mouse.click(695, 278); await page.waitForTimeout(800); await page.mouse.click(392, 317); await page.waitForTimeout(1200);
const bd = n => page.locator('vaadin-big-decimal-field').filter({ has: page.locator('label:text-is("' + n + '")') }).locator('input').first();
await bd('Минимальная сумма кредита').fill('100000'); await bd('Максимальная сумма кредита').fill('5000000'); await page.keyboard.press('Tab');
await page.getByRole('button', { name: 'Добавить' }).last().click(); await page.waitForTimeout(1500);
for (const v of ['12', '24']) {
  await page.locator('vaadin-button').filter({ hasText: /^\s*Создать\s*$/ }).last().click(); await page.waitForTimeout(1200);
  await page.mouse.click(1286, 221); await page.keyboard.type(v); await page.waitForTimeout(300);
  await page.locator('vaadin-button').filter({ hasText: /^\s*Сохранить\s*$/ }).last().click(); await page.waitForTimeout(1800);
}
await shot('03-terms-created');
console.log('DLG cells', JSON.stringify((await cells(page)).slice(-10)));
for (const v of ['12', '24']) { const c = page.locator('vaadin-grid-cell-content').filter({ hasText: new RegExp('^\\s*' + v + '\\s*$') }).last(); const y = (await c.boundingBox()).y + 8; await page.mouse.click(494, y); await page.waitForTimeout(400); }
await shot('03-terms-selected');
await page.locator('vaadin-button').filter({ hasText: /^\s*Выбрать\s*$/ }).last().click(); await page.waitForTimeout(1500);
await shot('03-tab2-done');
console.log('TAB2', JSON.stringify((await cells(page)).slice(0, 12)), JSON.stringify(await notes(page)));
if (process.argv[3] === 'save') { await page.locator('vaadin-button').filter({ hasText: /^\s*Сохранить\s*$/ }).last().click(); await page.waitForTimeout(3000); console.log('SAVE', JSON.stringify(await notes(page))); await shot('03-saved'); }
await ctx.close();

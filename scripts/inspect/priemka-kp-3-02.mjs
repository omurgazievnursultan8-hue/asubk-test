// №2: заявитель (юр. лицо) на «Основных данных» программы <id>. node ... <id> [поиск-текст]
import { open, BASE, cells, notes } from './priemka-kp-lib.mjs';
const [id, q] = process.argv.slice(2);
const { ctx, page, shot } = await open('pr-kp-admin');
await page.goto(BASE + 'loan-programs/' + id, { waitUntil: 'networkidle' }); await page.waitForTimeout(3000);
await page.getByRole('button', { name: 'Изменить', exact: true }).click().catch(() => {}); await page.waitForTimeout(2500);
console.log('URL', page.url());
const fi = i => page.locator('vaadin-form-item').nth(i);
await fi(15).locator('jmix-value-picker-button').first().click(); await page.waitForTimeout(2000);
await page.mouse.click(986, 387); await page.waitForTimeout(3000);
await shot('3-02-lookup');
console.log('LOOKUP', JSON.stringify((await cells(page)).slice(0, 40)));
if (q) {
  const row = page.locator('vaadin-grid-cell-content').filter({ hasText: q }).first();
  const bb = await row.boundingBox(); await page.mouse.click(494, bb.y + bb.height / 2); await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Выбрать' }).last().click(); await page.waitForTimeout(1500);
  await shot('3-02-after-lookup-choose');
  await page.getByRole('button', { name: 'Добавить' }).last().click().catch(() => console.log('add fail')); await page.waitForTimeout(1000);
  await shot('3-02-dlg-added');
  await page.getByRole('button', { name: 'Выбрать' }).last().click(); await page.waitForTimeout(1200);
  console.log('FIELD', (await fi(15).innerText()).replace(/\n/g, ' | '));
  await page.locator('vaadin-button').filter({ hasText: /^\s*Сохранить\s*$/ }).last().click(); await page.waitForTimeout(3000);
  console.log('SAVE', JSON.stringify(await notes(page)));
  await shot('3-02-saved');
}
await ctx.close();

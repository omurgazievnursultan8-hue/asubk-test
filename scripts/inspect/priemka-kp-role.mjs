// Create or extend own resource role priemka-kp-program-write (admin session).
// node ... new|edit <entityCode>...   -- per entity: entity policy (all actions) + attribute policy (all attrs, modify)
import { open, BASE, cells, notes } from './priemka-kp-lib.mjs';
const CODE = 'priemka-kp-program-write';
const [mode, ...ents] = process.argv.slice(2);
const { ctx, page, shot } = await open('admin');
page.setDefaultTimeout(10000);
await page.goto(BASE + (mode === 'new' ? 'sec/resource-role-models/new' : 'sec/resource-role-models/' + CODE), { waitUntil: 'networkidle' }); await page.waitForTimeout(3500);
if (mode === 'new') {
  await page.locator('vaadin-text-field').filter({ has: page.locator('label:text-is("Название")') }).locator('input').first().fill('Приёмка КП: запись программы');
  await page.locator('vaadin-text-field').filter({ has: page.locator('label:text-is("Код")') }).locator('input').first().fill(CODE);
  await page.locator('vaadin-text-area').filter({ has: page.locator('label:text-is("Описание")') }).locator('textarea').first().fill('Обход дефекта (приёмка 10.12): запись сущностей, вложенных в кредитную программу. Не настройка по ТЗ.');
}
const addPolicy = async (item) => {
  await page.locator('vaadin-menu-bar-button, vaadin-button').filter({ hasText: /^\s*Создать\s*$/ }).last().click(); await page.waitForTimeout(800);
  await page.getByText(item, { exact: true }).first().click(); await page.waitForTimeout(1800);
};
const pick = async (c) => {
  const cb = page.locator('vaadin-combo-box').filter({ has: page.locator('label:text-is("Сущность")') }).first();
  await cb.click(); await page.keyboard.type(c, { delay: 40 }); await page.waitForTimeout(1500);
  await page.locator('vaadin-combo-box-item').filter({ hasText: '(' + c + ')' }).first().click(); await page.waitForTimeout(1200);
};
const ok = async () => { await page.locator('vaadin-button').filter({ hasText: /^\s*OK\s*$/ }).last().click(); await page.waitForTimeout(1500); };
for (const e of ents) {
  try {
    await addPolicy('Политика сущностей'); await pick(e);
    await page.locator('vaadin-checkbox').filter({ has: page.locator('label:text-is("Все действия")') }).first().click(); await page.waitForTimeout(400);
    await ok();
    await addPolicy('Политика атрибутов сущностей'); await pick(e);
    const bb = await page.getByText('Все атрибуты (*)').first().boundingBox({ timeout: 10000 });
    await page.mouse.click(1154, bb.y + bb.height / 2); await page.waitForTimeout(400);
    const st = await page.evaluate(() => [...document.querySelectorAll('vaadin-dialog-overlay vaadin-checkbox')].slice(0, 6).map(c => c.checked));
    console.log(e, 'attr checks', JSON.stringify(st));
    await ok(); console.log('added', e);
  } catch (err) { console.log('FAIL', e, String(err).slice(0, 200)); await shot('role-fail-' + e); await page.locator('vaadin-button').filter({ hasText: /^\s*Отмена\s*$/ }).last().click().catch(() => {}); await page.waitForTimeout(800); }
}
console.log('POLICIES', JSON.stringify((await cells(page)).slice(0, 80)));
await shot('role-before-save');
await page.locator('vaadin-button').filter({ hasText: /^\s*OK\s*$/ }).last().click(); await page.waitForTimeout(3000);
console.log('SAVED', page.url(), JSON.stringify(await notes(page)));
await ctx.close();

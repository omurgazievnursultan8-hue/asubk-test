// №7/№11: pr-kp-kredit, новая заявка, выбор программы. node ... <programName> [choose]
import { open, BASE, cells, notes } from './priemka-kp-lib.mjs';
const [pname, choose] = process.argv.slice(2);
const { ctx, page, shot } = await open('pr-kp-kredit');
await page.goto(BASE + 'loan-applications', { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(3000);
await page.getByRole('button', { name: 'Создать', exact: true }).first().click(); await page.waitForTimeout(4500);
console.log('URL', page.url()); await shot('3-10-form');
console.log('FORM', (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(300, 1500));
const pb = await page.getByText('Кредитная программа', { exact: true }).locator('visible=true').last().boundingBox();
await page.mouse.click(1370, pb.y + 33); await page.waitForTimeout(3000);
for (let i = 0; i < 80; i += 4) { await page.evaluate((i) => { const g = [...document.querySelectorAll('vaadin-grid')].filter(e => e.offsetParent).pop(); g && g.scrollToIndex(i); }, i); await page.waitForTimeout(250); }
await page.evaluate(() => { const g = [...document.querySelectorAll('vaadin-grid')].filter(e => e.offsetParent).pop(); g && g.scrollToIndex(0); }); await page.waitForTimeout(600);
const c = await cells(page);
console.log('PICKER n', c.length, 'has program:', c.some(x => x.includes(pname)), 'HIT', JSON.stringify(c.filter(x => x.includes('Приёмка КП'))));
await shot('3-10-picker');
if (choose) {
  const loc = page.locator('vaadin-grid-cell-content').filter({ hasText: pname }).last();
  const bb = await loc.boundingBox(); console.log('row bb', !!bb);
  await page.mouse.click(494, bb.y + bb.height / 2); await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Выбрать' }).last().click(); await page.waitForTimeout(2500);
  await shot('3-10-chosen');
  if (choose === 'create') {
    await page.mouse.click(1370, 226); await page.waitForTimeout(3000);
    await shot('3-10-subj');
    const sc = await cells(page); console.log('SUBJ cells', JSON.stringify(sc.slice(0, 14)));
    const sr = page.locator('vaadin-grid-cell-content').filter({ hasText: 'Инфосистемс' }).last();
    const sb = await sr.boundingBox(); console.log('subj bb', !!sb);
    await page.mouse.click(520, sb.y + sb.height / 2); await page.waitForTimeout(500);
    const sel = page.getByRole('button', { name: 'Выбрать' }).last();
    if (await sel.isDisabled()) { await page.mouse.click(494, sb.y + sb.height / 2); await page.waitForTimeout(500); }
    await sel.click(); await page.waitForTimeout(2000);
    await page.locator('input[type=text]:visible').filter({ hasNot: page.locator('x') }).count();
    await page.mouse.click(1200, 603); await page.waitForTimeout(800); await shot('3-10-term-open');
    console.log('TERM items', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-select-item,vaadin-combo-box-item')].map(e => e.innerText.trim()))));
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    await page.mouse.click(720, 663); await page.keyboard.type('500000'); await page.keyboard.press('Tab'); await page.waitForTimeout(800);
    await shot('3-10-filled');
    await page.getByRole('button', { name: 'Создать', exact: true }).last().click(); await page.waitForTimeout(3500);
    console.log('NOTES', JSON.stringify(await notes(page))); await shot('3-10-created');
  }
  console.log('AFTER CHOOSE', (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(300, 1800));
}
else { await page.getByRole('button', { name: 'Отмена' }).last().click().catch(() => {}); await page.waitForTimeout(800); await page.getByRole('button', { name: 'Отмена' }).last().click().catch(() => {}); }
await ctx.close();

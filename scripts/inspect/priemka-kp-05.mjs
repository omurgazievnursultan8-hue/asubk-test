// autofill required (invalid) widgets tab by tab in edit mode. node ... <id> <tabIndex0>... ; saves at the end
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const [id, ...tabs] = process.argv.slice(2);
const { ctx, page, shot } = await open(process.env.LOGIN||'pr-kp-admin');
page.setDefaultTimeout(8000);
await page.goto(BASE + 'loan-programs/' + id, { waitUntil: 'networkidle' }); await page.waitForTimeout(3500);
const inv = () => page.evaluate(() => [...document.querySelectorAll('vaadin-select,vaadin-combo-box,jmix-combo-box-picker,vaadin-multi-select-combo-box,vaadin-big-decimal-field,vaadin-integer-field,vaadin-text-field,vaadin-date-picker,jmix-value-picker')].filter(e => e.offsetParent && !e.closest('vaadin-grid') && e.invalid).map((e, i) => ({ k: e.localName, l: (e.label || e.getAttribute('aria-label') || '').slice(0, 50), id: e.id })));
for (const t of tabs) {
  await page.locator('vaadin-tab').nth(+t).click(); await page.waitForTimeout(1500);
  console.log('--- TAB', t);
  for (let round = 0; round < 6; round++) {
    const list = await inv();
    console.log('INVALID', JSON.stringify(list));
    if (!list.length) break;
    const f = list[0];
    const el = page.locator('#' + f.id).first();
    try {
      if (f.k === 'vaadin-multi-select-combo-box' || f.k === 'jmix-combo-box-picker' || f.k === 'vaadin-combo-box' || f.k === 'vaadin-select') {
        if (f.k === 'jmix-combo-box-picker') { await el.locator('input').first().click(); await page.waitForTimeout(800); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(600); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(700); continue; }
        await el.click(); await page.waitForTimeout(1200);
        const items = await page.evaluate(() => [...document.querySelectorAll('vaadin-multi-select-combo-box-item,vaadin-combo-box-item,vaadin-select-item')].filter(e => e.offsetParent).map(e => e.innerText.trim()));
        console.log('  items', JSON.stringify(items.slice(0, 8)));
        await page.locator('vaadin-multi-select-combo-box-item:visible,vaadin-combo-box-item:visible,vaadin-select-item:visible').nth(f.k==='vaadin-multi-select-combo-box'?3:0).click({force:true}); await page.waitForTimeout(500);
        await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      } else if (f.k === 'jmix-value-picker') {
        await el.locator('jmix-value-picker-button').first().click(); await page.waitForTimeout(2500);
        const dc = await cells(page); console.log('  picker cells', JSON.stringify(dc.slice(0, 12)));
        const want = f.id === 'orderTermDaysMethodField' ? 'Actual/360' : f.id === 'orderTermTransactionOrderField' ? 'первочередный' : null;
        await (want ? page.locator('vaadin-grid-cell-content').filter({ hasText: want }).first() : page.locator('vaadin-grid-cell-content').nth(4)).click({ force: true });
        await page.waitForTimeout(500);
        await page.locator('vaadin-button').filter({ hasText: /^\s*Выбрать\s*$/ }).last().click(); await page.waitForTimeout(1200);
      } else if (f.k === 'vaadin-integer-field' || f.k === 'vaadin-big-decimal-field' || f.k === 'vaadin-text-field') { await el.locator('input').first().fill('10'); await page.keyboard.press('Tab'); }
      else { await el.locator('input').first().fill('10').catch(async () => { await el.fill('10'); }); await page.keyboard.press('Tab'); }
    } catch (e) { console.log('  fail', f.l, String(e).slice(0, 120)); await shot('05-fail-t' + t); break; }
    await page.waitForTimeout(500);
  }
  if (t === '7') {
    await page.getByRole('button', { name: 'Добавить' }).first().click(); await page.waitForTimeout(2500);
    console.log('  collateral dlg cells', JSON.stringify((await cells(page)).slice(-12)));
    await shot('05-collateral-dlg');
    const rb = await page.locator('vaadin-grid-cell-content').filter({ hasText: /^\s*Земельный участок\s*$/ }).first().boundingBox(); await page.mouse.click(494, rb.y + rb.height / 2); await page.waitForTimeout(500);
    await page.locator('vaadin-button').filter({ hasText: /^\s*Выбрать\s*$/ }).last().click().catch(e => console.log('  Выбрать fail')); await page.waitForTimeout(1500);
  }
  await shot('05-tab' + t);
}
await page.locator('vaadin-button').filter({ hasText: /^\s*Сохранить\s*$/ }).last().click(); await page.waitForTimeout(3000);
console.log('SAVE', JSON.stringify(await notes(page)));
console.log('TABS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-tab')].map(t => t.innerText.trim().replace(/\n/g, ' ')))));
await shot('05-saved');
await ctx.close();

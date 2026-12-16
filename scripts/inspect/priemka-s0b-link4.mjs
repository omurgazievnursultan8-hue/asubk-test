import { open, BASE, cells, buttons, fields, main } from './priemka-s0b-lib.mjs';
const {ctx,page} = await open('admin');
for (const id of [11]) {
  await page.goto(BASE+'employees/'+id,{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
  for (const t of ['Контактные данные','Командировки и отпуска','Стаж работы']) {
    await page.locator('vaadin-tab').filter({hasText:t}).first().click(); await page.waitForTimeout(1200);
    console.log('TAB',t,'F',await fields(page));
    console.log('  cells',(await cells(page)).filter(Boolean).slice(0,30).join(' | '));
    await page.screenshot({path:`.auth/priemka/step0/b/emp${id}-${t.slice(0,4)}.png`});
  }
}
await ctx.close();

import { open, BASE, fields } from './priemka-s0b-lib.mjs';
const {ctx,page} = await open('admin');
for (const login of process.argv.slice(2)) {
  await page.goto(BASE+'users',{waitUntil:'networkidle'}); await page.waitForTimeout(2000);
  await page.locator('vaadin-grid-sorter').first().click(); await page.waitForTimeout(1000); await page.locator('vaadin-grid-sorter').first().click(); await page.waitForTimeout(2000);
  let cell;
  for (let i=0;i<60;i+=3){ cell = page.locator('vaadin-grid-cell-content').filter({hasText:new RegExp('^'+login+'$')}).first(); if (await cell.isVisible().catch(()=>false)) break; await page.evaluate(k=>document.querySelector('vaadin-grid').scrollToIndex(k),i); await page.waitForTimeout(250); }
  await cell.dblclick(); await page.waitForTimeout(2500);
  console.log(login,(await fields(page)).filter(f=>/ФИО|Подраздел|Должность/.test(f)).join(' | '));
}
await ctx.close();

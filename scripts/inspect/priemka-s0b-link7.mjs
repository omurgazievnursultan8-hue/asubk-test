import { open, BASE, cells, buttons, fields, main } from './priemka-s0b-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'users',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
await page.locator('vaadin-grid-cell-content').filter({hasText:/^ernis$/}).first().click(); await page.waitForTimeout(1000);
const mbs = await page.locator('vaadin-menu-bar').all();
for (let i=0;i<mbs.length;i++){
  const b = mbs[i].locator('vaadin-menu-bar-button').last();
  if (!(await b.isVisible().catch(()=>false))) continue;
  await b.click().catch(()=>{}); await page.waitForTimeout(600);
  console.log('MB',i,await page.evaluate(()=>[...document.querySelectorAll('vaadin-menu-bar-item, vaadin-context-menu-item')].map(e=>e.innerText.trim())));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
}
await ctx.close();

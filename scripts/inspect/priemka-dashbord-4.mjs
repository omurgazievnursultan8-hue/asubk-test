import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
const role = process.argv[2];
const {ctx,page} = await open('pr-dash-adm');
await page.goto(BASE+'dashboard-role-layouts',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
const cb = page.locator('vaadin-combo-box').first();
await cb.locator('input').click(); await page.waitForTimeout(2500);
const seen = new Set(); let found=false;
for (let k=0;k<40 && !found;k++){
  const items = (await page.locator('vaadin-combo-box-item').allInnerTexts()).map(s=>s.trim()).filter(Boolean);
  items.forEach(i=>seen.add(i));
  const m = page.locator('vaadin-combo-box-item').filter({hasText:role}).first();
  if (await m.count() && await m.isVisible()) { await m.click(); found=true; break; }
  await page.evaluate(()=>{const s=document.querySelector('vaadin-combo-box-scroller'); if(s) s.scrollTop+=500;});
  await page.waitForTimeout(700);
}
console.log('found',found,'seen',seen.size);

await page.waitForTimeout(2500);
console.log((await main(page)).slice(0,900));
await page.screenshot({path:'.auth/priemka/dashbord/4-role.png'});
await ctx.close();

import { open, BASE, cells } from './priemka-s0b-lib.mjs';
const {ctx,page} = await open('admin');
for (const name of process.argv.slice(2)) {
  await page.goto(BASE+'datatl/data-model',{waitUntil:'networkidle'}); await page.waitForTimeout(2000);
  const cb = page.locator('vaadin-checkbox').filter({hasText:'системные'}); await cb.click().catch(()=>{});
  const tf = page.locator('vaadin-text-field').first().locator('input'); await tf.fill(name); await tf.press('Enter'); await page.waitForTimeout(2000);
  const all = (await cells(page)).filter(Boolean);
  console.log('#####',name,'MATCH',all.slice(0,30).join(' | '));
  const exact = page.locator('vaadin-grid-cell-content').filter({hasText:new RegExp('^'+name+'$','i')}).first();
  if (await exact.count()) { await exact.click(); await page.waitForTimeout(1500);
    const cs = await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid')].map(g=>[...g.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean).join(' | ')));
    console.log(cs[cs.length-1].slice(0,3500)); }
}
await ctx.close();

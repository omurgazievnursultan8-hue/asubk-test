import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
const {ctx,page} = await open('admin');
const id = process.argv[2]||'49';
await page.goto(BASE+'loan-credits/'+id,{waitUntil:'networkidle'}); await page.waitForTimeout(3500);
console.log('URL',page.url());
console.log((await main(page)).slice(0,700));
const tabs = await page.evaluate(()=>[...document.querySelectorAll('vaadin-tab')].map(t=>t.innerText.trim()));
console.log('TABS',tabs.join(' | '));
await page.locator('vaadin-tab',{hasText:/^Расчет/}).first().click(); await page.waitForTimeout(3000);
for (const dt of ['2026-12-09','2026-12-01']) {
  await page.evaluate(v=>{const dp=document.querySelector('vaadin-date-picker'); dp.value=v; dp.dispatchEvent(new CustomEvent('change',{bubbles:true}));},dt);
  await page.waitForTimeout(4000);
  const t = await main(page);
  console.log('DATE',dt, t.slice(t.indexOf('Остаток долга'),t.indexOf('Остаток долга')+260));
  const j=t.indexOf('На '+dt.split('-').reverse().join('.'));
  console.log('CALC', j>=0? t.slice(j,j+300):'no calc block');
  await page.screenshot({path:`.auth/priemka/otchetnost/6-calc-${id}-${dt}.png`});
}
await ctx.close();

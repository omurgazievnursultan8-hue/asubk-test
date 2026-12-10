import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
const {ctx,page} = await open('pr-otch-vse');
await page.goto(BASE+'fo-reports',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
await page.locator('vaadin-button').filter({hasText:'ФО-01'}).first().click({force:true});
await page.waitForTimeout(3000);
const d = page.locator('vaadin-date-picker').first().locator('input');
for (const dt of ['09.12.2026','01.12.2026']) {
  await page.evaluate(v=>{const dp=[...document.querySelectorAll('vaadin-date-picker')].find(e=>/Дата состояния/.test(e.label)); dp.value=v; dp.dispatchEvent(new CustomEvent('change',{bubbles:true}));},dt==='09.12.2026'?'2026-12-09':'2026-12-01'); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Запустить'}).click(); await page.waitForTimeout(6000);
  const [dl] = await Promise.all([page.waitForEvent('download',{timeout:40000}).catch(e=>null), page.getByRole('button',{name:'Скачать Excel'}).click()]);
  if (dl) { const f='.auth/priemka/otchetnost/fo01-'+dt+'.xlsx'; await dl.saveAs(f); console.log('DL',f);} else console.log('NO DL',dt);
  await page.screenshot({path:`.auth/priemka/otchetnost/5-fo01-${dt}.png`});
}
await ctx.close();

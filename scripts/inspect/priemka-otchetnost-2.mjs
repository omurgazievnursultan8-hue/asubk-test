import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
const {ctx,page} = await open('pr-otch-vse');
await page.goto(BASE+'fo-reports',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
const find = page.locator('vaadin-text-field').first();
const names = ()=>page.evaluate(()=>[...document.querySelectorAll('vaadin-button')].filter(b=>b.offsetParent&&/^ФО-/.test(b.innerText.trim())).map(b=>b.innerText.trim().replace(/\s+/g,' ')));
for (const q of ['ФО-01','комитет','ФО-27','просрочк']) {
  await find.locator('input').fill(q); await page.waitForTimeout(1800);
  console.log('Q',q,'=>',(await names()).join(' ; '));
}
await find.locator('input').fill('ФО-01'); await page.waitForTimeout(1500);
await page.screenshot({path:'.auth/priemka/otchetnost/2-search.png'});
await page.locator('vaadin-button').filter({hasText:'ФО-01'}).first().click({force:true});
await page.waitForTimeout(3500);
console.log('URL',page.url());
console.log('MAIN',(await main(page)).slice(0,2500));
console.log('BTN',(await buttons(page)).join(' ; '));
console.log('FIELDS',(await fields(page)).join(' | '));
await page.screenshot({path:'.auth/priemka/otchetnost/2-fo01.png'});
await ctx.close();

import { open, BASE, buttons, main } from './priemka-g-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'dashboard',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
const links = await page.evaluate(()=>[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')+' '+a.innerText.trim().slice(0,40)).filter(x=>x.trim()));
console.log(links.filter(l=>/dash|дашб|ради|layout|раскл/i.test(l)).join('\n'));
// admin tabs
console.log('TABS',await page.evaluate(()=>[...document.querySelectorAll('vaadin-tab')].map(t=>t.innerText.trim()).join(' | ')));
// ⋯ menu of the first block
const dots = page.locator('vaadin-menu-bar, vaadin-button').filter({hasText:'⋯'}).first();
await page.screenshot({path:'.auth/priemka/dashbord/1-admin.png'});
for (const r of ['dashboard-admin','dashboards','dashboard-roles','dashboard-layouts','dashboard-role-layouts','dashboard-settings','dashboard/admin']) {
  await page.goto(BASE+r,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(1500);
  console.log('ROUTE',r,'->',(await main(page)).slice(0,120));
}
await ctx.close();

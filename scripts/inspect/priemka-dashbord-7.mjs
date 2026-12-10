import { open, BASE, cells, buttons, fields, main } from './priemka-g-lib.mjs';
const tab = process.argv[2]||'Руководство';
const {ctx,page} = await open('admin');
await page.goto(BASE+'dashboard',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
await page.locator('vaadin-tab').filter({hasText:tab}).first().click(); await page.waitForTimeout(5000);
const t = await main(page);
console.log(t.slice(t.indexOf('Охват'), t.indexOf('Охват')+3500));
await page.screenshot({path:`.auth/priemka/dashbord/7-${tab.replace(/\W+/g,'_')}.png`});
await ctx.close();

// Read-only: visit /loan-credits/<id> for a range, print header summary.
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const [from, to] = [+process.argv[2], +process.argv[3]];
const ctx = await chromium.launchPersistentContext('.auth/profile-priemka-c', { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080}});
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto(BASE,{waitUntil:'networkidle',timeout:60000});
if (page.url().includes('/login')) { await page.fill('input[name=username]','admin'); await page.fill('input[name=password]','admin'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); }
for (let i = from; i <= to; i++) {
  await page.goto(BASE + 'loan-credits/' + i, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const t = await page.evaluate(() => {
    const x = (document.querySelector('main, vaadin-app-layout')?.innerText || '').replace(/\n+/g, ' / ');
    let a = x.indexOf('Кредит №'); if (a<0) a = x.indexOf('Кредит без');  if (a<0) a = x.indexOf('Кредит ');
    const m = x.slice(a, a + 900);
    const k = x.match(/Куратор[^/]*\/[^/]*\/[^/]*/);
    return m + ' ## ' + (k ? k[0] : '');
  });
  console.log('#' + i, t.slice(0, 700));
}
await ctx.close();

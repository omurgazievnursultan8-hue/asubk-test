// usage: node ... <login> <tries> [goodpw]  -- wrong password N times on a clean profile, then the right one
import { chromium } from 'playwright-core';
const [login,tries='5',good='Priemka-2026']=process.argv.slice(2);
const ctx = await chromium.launchPersistentContext('.auth/profile-badpw-'+login,{channel:'chrome',headless:true,ignoreHTTPSErrors:true,viewport:{width:1920,height:1080}});
const page = ctx.pages()[0]||await ctx.newPage();
const BASE='https://fkftest.okmot.kg/';
await page.goto(BASE+'login',{waitUntil:'networkidle'});
const attempt = async (pw,tag) => {
  await page.goto(BASE+'login',{waitUntil:'networkidle'}); await page.waitForTimeout(800);
  await page.fill('input[name=username]',login); await page.fill('input[name=password]',pw);
  await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
  const txt = await page.evaluate(()=>document.body.innerText.replace(/\s+/g,' ').slice(0,300));
  console.log(tag,'->',page.url().replace(BASE,''),'|',txt.slice(0,220));
  await page.screenshot({path:`.auth/priemka/polzovateli/badpw-${tag}.png`});
};
for (let i=1;i<=+tries;i++) await attempt('wrong-'+i,'bad'+i);
await attempt(good,'good');
await ctx.close();

import { chromium } from 'playwright-core';
export const BASE='https://fkftest.okmot.kg/';
export async function open(login='admin',pw='admin'){
  const dir = login==='admin' ? '.auth/profile-a-admin'+(process.env.ADM||'') : '.auth/profile-'+login;
  const ctx = await chromium.launchPersistentContext(dir,{channel:'chrome',headless:true,ignoreHTTPSErrors:true,viewport:{width:1920,height:1080}});
  const page = ctx.pages()[0]||await ctx.newPage();
  await page.goto(BASE,{waitUntil:'networkidle',timeout:60000});
  if (page.url().includes('/login')) {
    await page.fill('input[name=username]',login); await page.fill('input[name=password]',pw);
    await Promise.all([page.waitForNavigation({waitUntil:'networkidle'}).catch(()=>{}), page.keyboard.press('Enter')]);
    await page.waitForTimeout(4000);
  }
  return {ctx,page};
}

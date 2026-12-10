import { chromium } from 'playwright-core';
const ctx = await chromium.launchPersistentContext('.auth/profile-priemka', { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080}});
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('https://fkftest.okmot.kg/users',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
const input = page.getByRole('textbox').first();
console.log(await page.evaluate(()=>{
  const g=document.querySelector('vaadin-grid'); const cells=[...g.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' '));
  const hdr=cells.slice(0,12);
  const idx=cells.findIndex(c=>/^pr-/.test(c));
  return JSON.stringify({hdr, n:cells.length, pr:cells.map((c,i)=>/^pr-/.test(c)?cells.slice(Math.max(0,i-1),i+9):null).filter(Boolean)});
}));
await page.screenshot({path:'.auth/priemka/verify-users-list.png'});
await ctx.close();

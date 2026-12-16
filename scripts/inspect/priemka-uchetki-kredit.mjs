// pr-kredit: applications grid, Создать, program picker. Never saves an application.
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const ctx = await chromium.launchPersistentContext('.auth/profile-pr-kredit', { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080}});
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto(BASE+'loan-applications',{waitUntil:'networkidle'}); await page.waitForTimeout(4000);
console.log('URL', page.url());
if (page.url().includes('/login')) { await page.fill('input[name=username]','pr-kredit'); await page.fill('input[name=password]','Priemka-2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); await page.goto(BASE+'loan-applications',{waitUntil:'networkidle'}); await page.waitForTimeout(4000); }
const info = () => page.evaluate(() => ({
  btn: [...document.querySelectorAll('vaadin-button')].filter(b=>!b.closest('[slot=drawer]')&&b.offsetParent&&(b.innerText||'').trim()).map(b=>b.innerText.trim()+(b.hasAttribute('disabled')?' [off]':' [ON]')),
  text: (document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / ').slice(0,900),
  menu: [...document.querySelectorAll('vaadin-app-layout [slot=drawer] a, vaadin-app-layout [slot=drawer] vaadin-side-nav-item')].map(a=>(a.innerText||'').trim().split('\n')[0]),
}));
console.log('LIST', JSON.stringify(await info()));
await page.screenshot({path:'.auth/priemka/kredit2-list.png'});
const create = page.getByRole('button',{name:'Создать'}).first();
if (!(await create.evaluate(e=>e.hasAttribute('disabled')))) {
  await create.click(); await page.waitForTimeout(4000);
  console.log('FORM', page.url(), JSON.stringify(await info()));
  await page.screenshot({path:'.auth/priemka/kredit2-form.png'});
  // program picker = the «...» button right of the «Кредитная программа» field inside the dialog (1370,567 at 1920x1080)
  const pb = await page.getByText('Кредитная программа',{exact:true}).last().boundingBox();
  await page.mouse.click(1370, pb.y + 33); await page.waitForTimeout(3000);
  await page.screenshot({path:'.auth/priemka/kredit2-picker.png'});
  console.log('PICKER cells', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog vaadin-grid-cell-content, vaadin-dialog-overlay vaadin-grid-cell-content')].map(e=>e.innerText.trim()).filter(Boolean).slice(0,40))));
  await page.getByRole('button',{name:'Отмена'}).last().click().catch(()=>{});
  await page.waitForTimeout(1000);
  await page.getByRole('button',{name:'Отмена'}).last().click().catch(()=>{});
  await page.waitForTimeout(1500);
  console.log('AFTER CANCEL', page.url());
}
await ctx.close();

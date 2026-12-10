// Create 3 test users (admin session). Usage: node ... [create|list]
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const USERS = [
  ['pr-kp-admin','Администратор'],
  ['pr-kp-glavnyy','Главный администратор'],
  ['pr-kp-kredit','Кредитный специалист'],['pr-kp-dual','Админ+Главный'],
];
const PW = 'Priemka-2026';
const mode = process.argv[2] || 'create';
const ctx = await chromium.launchPersistentContext('.auth/profile-kp-su', { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080}});
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto(BASE, { waitUntil:'networkidle', timeout:60000 });
if (page.url().includes('/login')) {
  await page.fill('input[name=username]','admin'); await page.fill('input[name=password]','admin');
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle'}).catch(()=>{}), page.keyboard.press('Enter')]);
  await page.waitForTimeout(4000);
}
const shot = n => page.screenshot({ path:`.auth/priemka-kp/create-${n}.png` });
const cells = async () => page.evaluate(() => [...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')));
await page.goto(BASE+'users',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
const existing = await cells();
console.log('EXISTING pr-*:', existing.filter(c=>/^pr[-_]/.test(c)));
if (mode==='create') {
  if (existing.some(c=>/^pr-kp-(admin|glavnyy|kredit|dual)$/.test(c))) { console.log('ALREADY EXISTS - stop'); await ctx.close(); process.exit(2); }
  for (const [login,name] of USERS) {
    await page.goto(BASE+'users/new',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
    const fill = async (label,val) => { const f = page.locator('vaadin-text-field, vaadin-password-field, vaadin-email-field').filter({has:page.locator(`label:text-is("${label}")`)}).first(); await f.locator('input').first().fill(val); };
    await fill('Имя пользователя',login); await fill('Пароль',PW); await fill('Подтверждение пароля',PW);
    await fill('Имя',name); await fill('Фамилия','Приёмка КП');
    console.log('FIELDS', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-text-field,vaadin-password-field,vaadin-checkbox,vaadin-combo-box,vaadin-select')].map(e=>e.localName+':'+(e.label||'')+'='+(e.value??e.checked)))));
    await shot('form-'+login);
    await page.getByRole('button',{name:'OK',exact:true}).first().click();
    await page.waitForTimeout(3000); await shot('saved-'+login);
    console.log(login,'->',page.url(), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
  }
}
await ctx.close();

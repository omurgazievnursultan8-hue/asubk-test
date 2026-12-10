// Assign resource roles to the 3 new users (admin session).
import { chromium } from 'playwright-core';
const BASE = 'https://fkftest.okmot.kg/';
const USERS = [
  ['pr-kp-admin',['gov-decision-author','loan-program-author','ui-minimal','asubk.modules.4','asubk.modules.5']],
  ['pr-kp-glavnyy',['gov-decision-approver','gov-decision-admin','loan-program-approver','loan-program-admin','ui-minimal','asubk.modules.5']],
  ['pr-kp-kredit',['loan-application-specialist','ui-minimal','asubk.loan-applications.5','asubk.modules.4']],
  ['pr-kp-dual',['gov-decision-author','loan-program-author','gov-decision-approver','gov-decision-admin','loan-program-approver','loan-program-admin','ui-minimal','asubk.modules.4','asubk.modules.5']],
];
const only = process.argv[2];
const ctx = await chromium.launchPersistentContext('.auth/profile-kp-su', { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080}});
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto(BASE, { waitUntil:'networkidle', timeout:60000 });
const cells = () => page.evaluate(() => [...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean));
for (const [login, defRoles] of USERS) {
  if (only && only !== login) continue;
  const roles = process.argv.length > 3 ? process.argv.slice(3) : defRoles;  // extra codes: node ... <login> <code>... (additive)
  await page.goto(BASE+'sec/role-assignment/'+login,{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
  for (const r of roles) {
    await page.getByRole('button',{name:'Добавить'}).first().click(); await page.waitForTimeout(2000);
    await page.getByText('Фильтр',{exact:true}).last().click(); await page.waitForTimeout(800);
    const code = page.getByRole('textbox',{name:'Код',exact:true});
    await code.click(); await code.pressSequentially(r,{delay:30}); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
    await page.screenshot({path:`.auth/priemka-kp/roles-filter-${r}.png`});
    const rows = await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim()).filter(Boolean));
    console.log(login,r,'filtered:',JSON.stringify(rows.slice(-12)));
    const bb = await page.getByText(r,{exact:true}).filter({visible:true}).last().boundingBox({timeout:8000});
    console.log('row y',bb&&bb.y);
    await page.mouse.click(606, bb.y + bb.height/2);
    await page.waitForTimeout(500);
    await page.getByRole('button',{name:'Выбрать'}).click({timeout:5000}).catch(e=>console.log('choose fail',r));
    await page.waitForTimeout(1500);
  }
  console.log(login,'before OK:',JSON.stringify((await cells()).slice(0,30)));
  await page.screenshot({path:`.auth/priemka-kp/roles-${login}-pre-ok.png`});
  await page.getByRole('button',{name:'OK',exact:true}).first().click();
  await page.waitForTimeout(3000);
  console.log(login,'after OK ->',page.url(), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
}
await ctx.close();

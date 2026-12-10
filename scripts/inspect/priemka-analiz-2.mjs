import { open, BASE } from './priemka-g-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'dashboard',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
for (const g of ['Система кредитования','Корпоративное управление','Сервисы','Справочники','Администрирование','Отчеты']) { await page.getByText(g,{exact:false}).first().click().catch(()=>{}); await page.waitForTimeout(500); }
const links = await page.evaluate(()=>[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')+' '+a.innerText.trim().slice(0,50)).filter(x=>/anal|анал|period|период|methodolog|методик|финанс|reporting/i.test(x)));
console.log(links.join('\n'));
await ctx.close();

import { open, BASE } from './priemka-g-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'fo-reports',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
await page.getByText('Отчеты',{exact:true}).first().click(); await page.waitForTimeout(1500);
const links = await page.evaluate(()=>[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')+' '+a.innerText.trim().slice(0,40)).filter(x=>x.trim()));
console.log(links.join('\n'));
await ctx.close();

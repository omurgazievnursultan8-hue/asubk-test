// Fresh login as <login>, dump sidebar (top groups + leaf paths), open routes, report denial text, open "Создать" and cancel.
// Usage: node ... <login> <route>[+create] ...
import { open, BASE, cells, buttons, fields, main } from './priemka-s0b-lib.mjs';
const login = process.argv[2];
const routes = process.argv.slice(3);
const {ctx,page} = await open(login);
console.log('URL after login', page.url());
const menu = await page.evaluate(async () => {
  const drawer = document.querySelector('vaadin-app-layout [slot=drawer]'); if(!drawer) return ['NO DRAWER'];
  for (let k=0;k<4;k++){ drawer.querySelectorAll('vaadin-side-nav-item').forEach(i=>i.expanded=true); await new Promise(r=>setTimeout(r,250)); }
  return [...drawer.querySelectorAll('vaadin-side-nav-item')].map(i=>((i.getAttribute('path')||'')?('['+i.getAttribute('path')+']'):'')+([...i.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ')||i.innerText.split('\n')[0]));
});
console.log('MENU('+menu.length+'):', menu.join(' ; '));
for (const spec of routes) {
  const [route,flag] = spec.split('+');
  await page.goto(BASE+route,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(2500);
  const m = await main(page); const bs = await buttons(page);
  const denied = /Доступ запрещ|Access denied|нет доступа|Forbidden|не имеете|Недостаточно прав|Нет прав/i.test(await page.evaluate(()=>document.body.innerText));
  console.log('ROUTE',route,'->',page.url().replace(BASE,''),'DENIED:',denied,'\n  BTN',bs.join(' ; '),'\n  TXT',m.slice(0,260));
  await page.screenshot({path:`.auth/priemka/step0/b/chk-${login}-${route.replace(/\W+/g,'_')}.png`});
  if (flag==='create') {
    const cr = page.getByRole('button',{name:/^Создать|Добавить$/}).first();
    if (await cr.count()) { await cr.click().catch(()=>{}); await page.waitForTimeout(2500);
      console.log('  CREATE ->',page.url().replace(BASE,''),'F',(await fields(page)).join(' | ').slice(0,600));
      console.log('  DENIED?',/Доступ запрещ/i.test(await page.evaluate(()=>document.body.innerText)));
      await page.screenshot({path:`.auth/priemka/step0/b/chk-${login}-${route.replace(/\W+/g,'_')}-create.png`});
      const cancel = page.getByRole('button',{name:'Отмена'}).first(); if (await cancel.count()) await cancel.click().catch(()=>{});
    } else console.log('  NO CREATE BUTTON');
  }
}
await ctx.close();

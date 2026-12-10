// read-only exploration: node ... <login> <route>
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const login = process.argv[2], route = process.argv[3];
const { ctx, page, shot } = await open(login);
console.log('after login', page.url());
await page.goto(BASE+route,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3500);
await shot(`explore-${login}-${route.replace(/\W+/g,'_')}`);
console.log(page.url()); console.log('TOOLBAR', (await toolbar(page)).join(' ; '));
console.log('CELLS', JSON.stringify((await cells(page)).slice(0,80)));
console.log('TEXT', (await page.evaluate(()=>document.querySelector('main,vaadin-app-layout')?.innerText||'')).slice(0,600).replace(/\n+/g,' / '));
await ctx.close();

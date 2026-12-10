// debug: open a route as a login, print url + toolbar, screenshot. node ... <login> <route>
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const { ctx, page, shot } = await open(process.argv[2] || 'admin');
console.log(page.url());
await page.goto(BASE + (process.argv[3] || 'sec/role-assignment/pr-kp-admin'), { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
console.log(page.url(), (await toolbar(page)).join(';'));
await shot('dbg');
await ctx.close();

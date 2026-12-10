import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
// ruk-a: open scan; admin: list numbers
let {ctx,page}=await open('pr-ruk-a');
await page.goto(BASE+'incoming-documents/01a25f31-9a9e-7415-b5fb-06233057018b',{waitUntil:'networkidle'});await page.waitForTimeout(2500);
const [pop]=await Promise.all([ctx.waitForEvent('page',{timeout:8000}).catch(()=>null),page.getByText('scan.pdf').first().click()]);
await page.waitForTimeout(3000);
console.log('popup',pop&&pop.url(), 'pages',ctx.pages().map(p=>p.url()));
await ctx.close();
process.env.AP='.auth/profile-v-admin';
({ctx,page}=await open('admin'));
await page.goto(BASE+'incoming-documents',{waitUntil:'networkidle'});await page.waitForTimeout(3500);
const cs=await cells(page);
console.log('N cells',cs.length, cs.slice(0,80).join(' | '));
await ctx.close();

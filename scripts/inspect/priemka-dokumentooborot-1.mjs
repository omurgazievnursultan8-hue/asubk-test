import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
const {ctx,page}=await open('pr-registrator');
await page.goto(BASE+'incoming-documents',{waitUntil:'networkidle'});await page.waitForTimeout(2500);
console.log(page.url(),'\nBTN',(await buttons(page)).join(' ; '),'\n',(await main(page)).slice(0,1200));
await page.screenshot({path:'.auth/priemka/dokumentooborot/in-list.png'});
const b=page.getByRole('button',{name:/Создать|Зарегистрировать/}).first();
if(await b.count()){await b.click();await page.waitForTimeout(3000);console.log(page.url(),'\nF',(await fields(page)).join('\n '),'\nBTN',(await buttons(page)).join(' ; '));await page.screenshot({path:'.auth/priemka/dokumentooborot/in-new.png'});}
await ctx.close();

// item 3: pledge tab. env LOGIN, step by arg
import {open,BASE,txt,btns,notes} from './priemka-a1-lib.mjs';
const login=process.env.LOGIN||'admin', id=process.argv[2]||'209';
const {ctx,page}=await open(login);
await page.goto(BASE+'loan-applications/'+id,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
await page.locator('vaadin-tab',{hasText:'Залог'}).first().click(); await page.waitForTimeout(2000);
await page.screenshot({path:'.auth/priemka/zayavka/pledge-1.png'});
console.log(JSON.stringify(await btns(page)));
await page.getByText('Добавить предмет',{exact:true}).click(); await page.waitForTimeout(2500); await page.screenshot({path:'.auth/priemka/zayavka/pledge-2.png'});


const SUM=process.env.SUM||'1196000';
await page.mouse.click(754,324); await page.waitForTimeout(800);
await page.locator('vaadin-select-item,vaadin-combo-box-item').filter({hasText:new RegExp('^'+(process.env.KIND||'Недвижимое имущество'))}).first().click(); await page.waitForTimeout(1000);
await page.mouse.click(1166,324); await page.waitForTimeout(1000);
console.log('SUB',await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item,vaadin-select-item')].map(e=>e.innerText.trim())));
if(process.env.SUBT){await page.keyboard.type(process.env.SUBT);await page.waitForTimeout(800);} await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
await page.mouse.click(1166,430); await page.keyboard.type(SUM); await page.keyboard.press('Tab');
await page.waitForTimeout(800);
await page.mouse.click(895,596); await page.waitForTimeout(2500); await page.mouse.click(910,312); await page.keyboard.type('Металл Торг'); await page.keyboard.press('Enter'); await page.waitForTimeout(2500); await page.mouse.click(1000,484); await page.waitForTimeout(800); await page.mouse.click(525,847); await page.waitForTimeout(2000); await page.screenshot({path:'.auth/priemka/zayavka/pledge-3.png'});
await page.getByRole('button',{name:'OK',exact:true}).click(); await page.waitForTimeout(3000);
console.log('NOTES',JSON.stringify(await notes(page)));
console.log((await txt(page)).replace(/.*Отправка/,'Отправка').slice(0,500));
await page.screenshot({path:'.auth/priemka/zayavka/pledge-4.png'});
await page.evaluate(()=>{[...document.querySelectorAll('vaadin-button')].find(b=>b.innerText.trim()==='Сохранить').click()}); await page.waitForTimeout(3500);
console.log('SAVE',JSON.stringify(await notes(page)));
await ctx.close();

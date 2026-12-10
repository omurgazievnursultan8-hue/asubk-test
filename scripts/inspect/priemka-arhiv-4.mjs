import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
const {ctx,page}=await open('pr-arhivarius');
await page.goto(BASE+'archive-folders',{waitUntil:'networkidle'});await page.waitForTimeout(3500);
await page.locator('vaadin-button',{hasText:'Принять папку'}).first().click();await page.waitForTimeout(2500);
async function pickCombo(c,text){await c.click();await c.fill(text);await page.waitForTimeout(2000);await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await page.waitForTimeout(1200);}
await pickCombo(page.getByRole('combobox',{name:'Вид папки'}).last(),'ТЕСТ Claude');
await pickCombo(page.getByRole('combobox',{name:'Заёмщик'}).last(),'Ноокат');
await page.locator('vaadin-integer-field input').last().fill('1');
await pickCombo(page.getByRole('combobox',{name:'Ярус'}).last(),'ГУУР');
await pickCombo(page.getByRole('combobox',{name:'Сдал'}).last(),'ЖАНЫШОВА');
await page.screenshot({path:'.auth/priemka/arhiv/p4a.png'});
await page.getByRole('button',{name:'Принять',exact:true}).click();await page.waitForTimeout(3500);
console.log('NOTIF',await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText)));
console.log((await cells(page)).join(' | ').slice(0,1500));
await page.screenshot({path:'.auth/priemka/arhiv/p4b.png'});
await ctx.close();
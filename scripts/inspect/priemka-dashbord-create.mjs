// Create one pr-* user (own admin profile): node ... <login> <Имя>
import { open, BASE } from './priemka-g-lib.mjs';
const [login,name] = process.argv.slice(2);
const PW = 'Priemka-2026';
const {ctx,page} = await open('admin');
await page.goto(BASE+'users/new',{waitUntil:'networkidle'}); await page.waitForTimeout(2000);
const fill = async (label,val) => { const f = page.locator('vaadin-text-field, vaadin-password-field').filter({has:page.locator(`label:text-is("${label}")`)}).first(); await f.locator('input').first().fill(val); };
await fill('Имя пользователя',login); await fill('Пароль',PW); await fill('Подтверждение пароля',PW); await fill('Имя',name); await fill('Фамилия','Приёмка');
await page.getByRole('button',{name:'OK',exact:true}).first().click();
await page.waitForTimeout(2500);
console.log(login,'->',page.url().replace(BASE,''), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
await ctx.close();

// node priemka-s0a-create.mjs [login...]  — creates pr-* users for the credit chain (skips none: run only for missing)
import {open,BASE} from './priemka-s0a-lib.mjs';
const USERS=[
['pr-golfil','Сотрудник головного филиала'],['pr-riski','Сотрудник отдела рисков'],['pr-kredotd','Сотрудник кредитного отдела'],['pr-otdzalog','Сотрудник отдела залога'],
['pr-chlen1','Член комиссии 1'],['pr-chlen2','Член комиссии 2'],['pr-predsed','Председатель комиссии'],
['pr-kurator','Куратор'],['pr-buh','Бухгалтер'],['pr-kurzalog','Куратор залога'],['pr-komitet','Комитет'],
['pr-srmik','Заключант СРМиК'],['pr-dpozakl','Заключант ДПО'],['pr-sekr','Секретарь комитета'],['pr-dpo','Сотрудник ДПО'],['pr-opk','Сотрудник ОПК'],
['pr-inspektor','Кредитный инспектор'],['pr-kuradm','Администратор кураторства'],['pr-zava','Заведующий отдела А'],['pr-imush','Специалист по имуществу'],['pr-zavsra','Заведующий Сектором по работе с активами']];
const only=process.argv.slice(2);
const {ctx,page}=await open();
for (const [login,name] of USERS) {
  if (only.length && !only.includes(login)) continue;
  await page.goto(BASE+'users/new',{waitUntil:'networkidle'}); await page.waitForTimeout(2000);
  const fill = async (label,val) => { const f = page.locator('vaadin-text-field, vaadin-password-field, vaadin-email-field').filter({has:page.locator(`label:text-is("${label}")`)}).first(); await f.locator('input').first().fill(val); };
  await fill('Имя пользователя',login); await fill('Пароль','Priemka-2026'); await fill('Подтверждение пароля','Priemka-2026');
  await fill('Имя',name); await fill('Фамилия','Приёмка');
  await page.getByRole('button',{name:'OK',exact:true}).first().click();
  await page.waitForTimeout(2500);
  console.log(login,'->',page.url(),JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
}
await ctx.close();

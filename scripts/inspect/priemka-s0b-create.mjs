// Create pr-* test users (own admin profile). Skips existing logins. Never edits existing users.
import { open, BASE, cells } from './priemka-s0b-lib.mjs';
const USERS = [
  ['pr-kadrovik','Кадровик'],
  ['pr-sotr-z','Сотрудник З'],
  ['pr-registrator','Регистратор'],
  ['pr-ruk-a','Руководитель отдела А'],
  ['pr-ruk-b','Руководитель отдела Б'],
  ['pr-isp-a1','Первый исполнитель — сотрудник отдела А'],
  ['pr-isp-a2','Второй исполнитель — сотрудник отдела А'],
  ['pr-sotr-v','Сотрудник отдела В'],
  ['pr-arhivarius','Архивариус'],
  ['pr-arh-a','Сотрудник А (архив)'],
  ['pr-arh-b','Сотрудник Б (архив)'],
  ['pr-arh-v','Сотрудник В (архив)'],
  ['pr-zav-r','Заведующий отделом Р'],
  ['pr-r-a','Сотрудник отдела Р — А'],
  ['pr-r-b','Сотрудник отдела Р — Б'],
  ['pr-r-v','Сотрудник отдела Р — В'],
  ['pr-kur-p','Куратор дела взыскания по кредиту П'],
  ['pr-otch-vse','Сотрудник с доступом ко всем кредитам'],
  ['pr-otch-sbor','Сотрудник с правом собирать отчёты'],
  ['pr-otch-a','Сотрудник отдела А (отчётность)'],
  ['pr-otch-b','Сотрудник отдела Б (отчётность)'],
  ['pr-dash-ruk','Руководство'],
  ['pr-dash-kur-a','Куратор А'],
  ['pr-an-kur','Ведущий куратор заёмщика З'],
  ['pr-an-otdel','Сотрудник отдела анализа'],
];
const PW = 'Priemka-2026';
const only = process.argv.slice(2);
const {ctx,page} = await open('admin');
await page.goto(BASE+'users',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
const existing = new Set();
for (let i=0;i<40;i+=6){ await page.evaluate(k=>document.querySelector('vaadin-grid').scrollToIndex(k),i); await page.waitForTimeout(300); (await cells(page)).forEach(c=>existing.add(c)); }
for (const [login,name] of USERS) {
  if (only.length && !only.includes(login)) continue;
  if (existing.has(login)) { console.log('EXISTS',login); continue; }
  await page.goto(BASE+'users/new',{waitUntil:'networkidle'}); await page.waitForTimeout(2000);
  const fill = async (label,val) => { const f = page.locator('vaadin-text-field, vaadin-password-field').filter({has:page.locator(`label:text-is("${label}")`)}).first(); await f.locator('input').first().fill(val); };
  await fill('Имя пользователя',login); await fill('Пароль',PW); await fill('Подтверждение пароля',PW); await fill('Имя',name); await fill('Фамилия','Приёмка');
  await page.getByRole('button',{name:'OK',exact:true}).first().click();
  await page.waitForTimeout(2500);
  console.log(login,'->',page.url().replace(BASE,''), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
}
await ctx.close();

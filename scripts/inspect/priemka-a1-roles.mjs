// node priemka-s0a-roles.mjs <login> <code>...   additive; logs in as admin if needed
import {open,BASE} from './priemka-a1-lib.mjs';
const [login,...roles]=process.argv.slice(2);
const {ctx,page}=await open('admin');
await page.goto(BASE+'sec/role-assignment/'+login,{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
const have=await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim()).filter(Boolean));
console.log(login,'ALREADY:',JSON.stringify(have.slice(0,40)));
for (const r of roles) {
  if (have.includes(r)) { console.log('skip',r); continue; }
  await page.getByRole('button',{name:'Добавить'}).first().click(); await page.waitForTimeout(2000);
  await page.getByText('Фильтр',{exact:true}).last().click(); await page.waitForTimeout(800);
  const code=page.getByRole('textbox',{name:'Код',exact:true});
  await code.click(); await code.pressSequentially(r,{delay:30}); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
  const bb=await page.getByText(r,{exact:true}).filter({visible:true}).last().boundingBox({timeout:8000}).catch(()=>null);
  if(!bb){console.log('NOT FOUND',r);await page.getByRole('button',{name:'Отмена'}).last().click().catch(()=>{});continue;}
  await page.mouse.click(606,bb.y+bb.height/2); await page.waitForTimeout(500);
  await page.getByRole('button',{name:'Выбрать'}).click({timeout:5000}).catch(()=>console.log('choose fail',r));
  await page.waitForTimeout(1500);
}
const rows=await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim()).filter(Boolean));
console.log(login,'BEFORE OK:',JSON.stringify(rows.slice(0,40)));
await page.getByRole('button',{name:'OK',exact:true}).first().click(); await page.waitForTimeout(3000);
console.log(login,'->',page.url(),JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
await ctx.close();

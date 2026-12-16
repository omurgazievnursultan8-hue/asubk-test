import { open, BASE, cells } from './priemka-g-lib.mjs';
const {ctx,page} = await open('admin');
await page.goto(BASE+'sec/role-assignment/pr-dash-adm',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
await page.getByRole('button',{name:'Добавить'}).first().click(); await page.waitForTimeout(2000);
await page.getByText('Фильтр',{exact:true}).last().click(); await page.waitForTimeout(800);
const code = page.getByRole('textbox',{name:'Код',exact:true});
await code.click(); await code.pressSequentially('dashboard',{delay:30}); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
const seen = new Set();
for (let i=0;i<60;i+=5){ await page.evaluate(k=>{const gs=[...document.querySelectorAll('vaadin-grid')]; gs[gs.length-1].scrollToIndex(k);},i); await page.waitForTimeout(300); (await cells(page)).forEach(c=>{if(/dashboard|Дашборд/i.test(c)) seen.add(c);}); }
console.log([...seen].join('\n'));
await ctx.close();

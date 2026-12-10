import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
for (const login of process.argv.slice(2)) {
  const {ctx,page}=await open(login);
  await page.goto(BASE+'tasks',{waitUntil:'networkidle'});await page.waitForTimeout(2500);
  const b=page.locator('vaadin-button',{hasText:'Поручить'}).first();
  if(!(await b.count())){console.log(login,'NO Поручить', (await buttons(page)).join(';'));await ctx.close();continue;}
  await b.click();await page.waitForTimeout(2500);
  const who=await page.evaluate(()=>[...document.querySelectorAll('jmix-value-picker')].map(v=>v.id+'='+(v.querySelector('input')?.value||v.value||v.innerText)));
  console.log(login,JSON.stringify(who));
  await ctx.close();
}

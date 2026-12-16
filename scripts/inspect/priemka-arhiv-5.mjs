import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
const {ctx,page}=await open('pr-arhivarius');
await page.goto(BASE+'archive-folders?section=borrowers',{waitUntil:'networkidle'});await page.waitForTimeout(3500);
const t=await page.evaluate(()=>document.body.innerText);
console.log('Nookat in list:',t.includes('Ноокат'),'; shown:',(t.match(/Показано: \d+/)||[])[0]);
await page.goto(BASE+'archive-folders',{waitUntil:'networkidle'});await page.waitForTimeout(3500);
const row=page.locator('vaadin-grid-cell-content',{hasText:'А-000004'}).first();
await row.evaluate(el=>{const tr=el.assignedSlot.parentElement.parentElement;const first=tr.children[0].querySelector('slot').assignedNodes()[0];(first.querySelector('vaadin-checkbox')||first).click();});
await page.waitForTimeout(800);
await page.locator('vaadin-button',{hasText:'Печать ярлыков'}).click();await page.waitForTimeout(1500);
const [pop,dl]=await Promise.all([page.context().waitForEvent('page',{timeout:12000}).catch(()=>null),page.waitForEvent('download',{timeout:12000}).catch(()=>null),page.getByRole('button',{name:'Печать',exact:true}).click()]);
await page.waitForTimeout(3000);
console.log('popup',pop&&pop.url(),'download',dl&&dl.suggestedFilename());
if(dl){await dl.saveAs('.auth/priemka/arhiv/label.'+(dl.suggestedFilename().split('.').pop()));}
console.log('NOTIF',await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText)));
await ctx.close();

import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
// usage: out.mjs <login> <topic>
const [login,topic]=process.argv.slice(2);
const {ctx,page}=await open(login);
await page.goto(BASE+'outgoing-documents/new',{waitUntil:'networkidle'});await page.waitForTimeout(3000);
async function pick(x,rowText){
  await page.mouse.click(x,240);await page.waitForTimeout(2500);
  const cell=page.locator('vaadin-grid-cell-content',{hasText:rowText}).first();
  console.log('row',rowText,await cell.count());
  await cell.click();await page.waitForTimeout(500);
  await page.getByRole('button',{name:'Выбрать'}).click();await page.waitForTimeout(1500);
}
await pick(1035,'ТЕМИРЛАН УУЛУ ТОБОКЕЛ');
await pick(1819,'Финансово-кредитный фонд');
await page.locator('vaadin-select').first().click();await page.waitForTimeout(800);
await page.locator('vaadin-select-item',{hasText:'Письмо'}).first().click();await page.waitForTimeout(500);
const tf=page.locator('vaadin-text-field input');
console.log('tf',await tf.count());
await tf.nth(1).fill(topic);
await page.screenshot({path:`.auth/priemka/dokumentooborot/out-filled-${login}.png`});
console.log((await fields(page)).join('\n'));
await page.locator('vaadin-button',{hasText:'На рассмотрение'}).click();await page.waitForTimeout(3500);
console.log(page.url());
await page.screenshot({path:`.auth/priemka/dokumentooborot/out-after-${login}.png`});
console.log((await buttons(page)).join(' ; '));
await page.goto(BASE+'outgoing-documents',{waitUntil:'networkidle'});await page.waitForTimeout(3500);
console.log((await cells(page)).join(' | ').slice(0,1500));
await ctx.close();

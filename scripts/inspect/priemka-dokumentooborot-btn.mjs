import { open, BASE, cells, buttons, fields, main } from './priemka-v-lib.mjs';
// usage: btn.mjs <login> <url-path> <button text> [fill text]  -> click button, dump dialog
const [login,route,btn,txt]=process.argv.slice(2);
const {ctx,page}=await open(login);
await page.goto(BASE+route,{waitUntil:'networkidle'});await page.waitForTimeout(3000);
await page.locator('vaadin-button',{hasText:btn}).first().click();await page.waitForTimeout(2500);
console.log(page.url());
console.log('DLG',await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay,vaadin-notification-card')].map(d=>d.innerText).join('|')));
console.log((await fields(page)).join('\n'));
console.log((await buttons(page)).join(' ; '));
await page.screenshot({path:`.auth/priemka/dokumentooborot/btn-${login}.png`});
await ctx.close();

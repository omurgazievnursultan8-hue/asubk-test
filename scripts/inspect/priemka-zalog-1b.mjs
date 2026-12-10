// check item 1 result: search by cadastral code in list, open card
import {open,go,dump,shot} from './priemka-a2-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN||'pr-kurzalog');
await go(page,'loan-collateral-items');
await page.locator('input').first().fill('01-А2-0001-0001'); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
await shot(page,'zalog','1b-search');
console.log(await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.replace(/\s+/g,' ').trim()).filter(Boolean).slice(0,40)));
await ctx.close();

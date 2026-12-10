// «Предпросмотр» (вкладка 9) программы <id>: текст страницы. node ... <login> <id>
import { open, BASE } from './priemka-kp-lib.mjs';
const [login, id] = process.argv.slice(2);
const { ctx, page, shot } = await open(login);
await page.goto(BASE + 'loan-programs/' + id + '?mode=readonly', { waitUntil: 'networkidle' }); await page.waitForTimeout(5000);
await page.locator('vaadin-tab').nth(8).click(); await page.waitForTimeout(3000);
await page.setViewportSize({width:1920,height:2600}); await page.waitForTimeout(1500); const t = await page.evaluate(() => { const o = []; for (const e of document.querySelectorAll('vaadin-form-item')) if (e.offsetParent) o.push(e.innerText.replace(/\s+/g, ' ')); return o; });
console.log('PREVIEW', JSON.stringify(t.slice(0)));
await shot('3-06-preview-' + id);
await ctx.close();

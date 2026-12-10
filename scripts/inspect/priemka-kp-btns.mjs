// select program row in list, dump ALL toolbar buttons incl. unnamed (id, tooltip, icon, disabled). node ... <login> <nameText>
import { open, BASE, cells } from './priemka-kp-lib.mjs';
const [login, name] = process.argv.slice(2);
const { ctx, page, shot } = await open(login);
await page.goto(BASE + 'loan-programs?pagination_firstResult=0&pagination_maxResults=100', { waitUntil: 'networkidle' }).catch(() => {}); await page.waitForTimeout(3000);
await page.locator('vaadin-grid-cell-content').filter({ hasText: name }).first().click(); await page.waitForTimeout(2000);
console.log(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-button,vaadin-menu-bar-button,vaadin-menu-bar')].filter(b => b.offsetParent && !b.closest('[slot=drawer]') && !b.closest('vaadin-grid')).map(b => ((b.innerText || '').trim() || b.id || b.getAttribute('title') || b.getAttribute('aria-label') || b.querySelector('vaadin-icon')?.getAttribute('icon') || '?') + '#' + (b.id || '') + (b.hasAttribute('disabled') ? '[off]' : '[ON]')))));
console.log(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-button,vaadin-menu-bar-button')].filter(b => b.offsetParent && !b.id && !b.closest('vaadin-grid') && !b.closest('[slot=drawer]')).map(b => b.outerHTML.replace(/\s+/g, ' ').slice(0, 300)))));
await shot('btns-' + login);
await ctx.close();

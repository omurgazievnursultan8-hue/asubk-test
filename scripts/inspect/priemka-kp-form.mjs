// dump form items (label, widget) for every tab of a new program as pr-kp-admin
import { open, BASE } from './priemka-kp-lib.mjs';
const { ctx, page, shot } = await open(process.env.LOGIN || 'pr-kp-admin');
await page.goto(BASE + 'loan-programs/new', { waitUntil: 'networkidle' }); await page.waitForTimeout(3500);
const dump = () => page.evaluate(() => [...document.querySelectorAll('vaadin-form-item')].filter(e => e.offsetParent).map((e, i) => {
  const w = [...e.children].filter(c => c.slot !== 'label').map(c => c.localName + (c.querySelector?.('jmix-value-picker-button') ? '+picker' : '')).join(',');
  return (e.innerText.split('\n')[0] || '').trim().slice(0, 40) + ' <' + w + '>';
}));
const tabs = await page.evaluate(() => [...document.querySelectorAll('vaadin-tab')].map(t => t.innerText.trim().replace(/\n/g, ' ')));
console.log('TABS', JSON.stringify(tabs));
for (let t = 0; t < tabs.length; t++) {
  await page.locator('vaadin-tab').nth(t).click(); await page.waitForTimeout(1200);
  console.log('--- TAB', t + 1, tabs[t]);
  (await dump()).forEach((x, i) => console.log(i, x));
  console.log('BTNS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('vaadin-button')].filter(b => b.offsetParent && !b.closest('[slot=drawer]')).map(b => (b.innerText || b.getAttribute('title') || '').trim()).filter(Boolean))));
  await shot('form-tab' + (t + 1));
}
await ctx.close();

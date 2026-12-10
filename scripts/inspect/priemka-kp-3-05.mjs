// open program card by id, dump visible field values per tab + screenshot per tab. node ... <login> <id> [edit]
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const [login, id, edit] = process.argv.slice(2);
const { ctx, page, shot } = await open(login);
await page.goto(BASE + 'loan-programs/' + id + (edit ? '' : '?mode=readonly'), { waitUntil: 'networkidle' }); await page.waitForTimeout(3500);
console.log('URL', page.url(), 'BTN', (await toolbar(page)).join(' ; '));
const tabs = await page.evaluate(() => [...document.querySelectorAll('vaadin-tab')].map(t => t.innerText.trim().replace(/\n/g, ' ')));
for (let t = 0; t < tabs.length; t++) {
  await page.locator('vaadin-tab').nth(t).click(); await page.waitForTimeout(1300);
  const vals = await page.evaluate(() => {
    const out = [];
    for (const e of document.querySelectorAll('vaadin-form-item')) {
      if (!e.offsetParent) continue;
      const lab = (e.innerText.split('\n')[0] || '').trim();
      const w = [...e.querySelectorAll('input,textarea')].map(i => i.value).filter(Boolean).join('|');
      const chips = [...e.querySelectorAll('vaadin-multi-select-combo-box-chip')].map(c => c.label || c.innerText).join(';');
      const chk = [...e.querySelectorAll('vaadin-checkbox')].map(c => c.checked ? 'ДА' : 'нет').join('');
      out.push(lab.slice(0, 30) + '=' + (w || chips || chk));
    }
    return out;
  });
  const grid = (await cells(page)).slice(0, 40);
  console.log('--- TAB', t + 1, tabs[t]); console.log('FORM', JSON.stringify(vals)); console.log('GRID', JSON.stringify(grid));
  await shot('3-card' + id + '-' + login + '-t' + (t + 1));
}
await ctx.close();

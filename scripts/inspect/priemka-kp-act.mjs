// generic: node ... <login> <route> <rowText> [button] [reason]
// selects the grid row containing rowText, prints toolbar state, optionally clicks button, fills dialog textarea with reason, confirms.
import { open, BASE, cells, toolbar, notes } from './priemka-kp-lib.mjs';
const [login, route, rowText, button, reason] = process.argv.slice(2);
const tag = `${login}-${route}-${(button||'view').replace(/\W+/g,'')}`;
const { ctx, page, shot } = await open(login);
await page.goto(BASE+route+'?pagination_firstResult=0&pagination_maxResults=100',{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(3000);
const row = page.locator('vaadin-grid-cell-content').filter({hasText:rowText}).first();
console.log('row count', await row.count());
await row.click({timeout:10000}); await page.waitForTimeout(1200);
console.log('TOOLBAR', (await toolbar(page)).join(' ; '));
await shot('act-'+tag+'-sel');
if (button) {
  const b = page.getByRole('button',{name:button,exact:true}).first();
  console.log('button count', await page.getByRole('button',{name:button,exact:true}).count());
  await b.click({timeout:8000}); await page.waitForTimeout(2500);
  await shot('act-'+tag+'-clicked');
  const dlg = await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay, vaadin-confirm-dialog-overlay')].map(e=>e.innerText.replace(/\n+/g,' / ')));
  console.log('DIALOG', JSON.stringify(dlg), 'URL', page.url());
  console.log('NOTES', JSON.stringify(await notes(page)));
  if (dlg.length) {
    if (reason) {
      const ta = page.locator('vaadin-dialog-overlay vaadin-text-area textarea, vaadin-dialog-overlay textarea, vaadin-confirm-dialog-overlay textarea, vaadin-dialog-overlay input[type=text]').first();
      if (await ta.count()) await ta.fill(reason);
    }
    await shot('act-'+tag+'-dialog');
    const ok = page.locator('vaadin-dialog-overlay, vaadin-confirm-dialog-overlay').getByRole('button').filter({hasText:/^(OK|Да|Подтвердить|Выполнить|Отправить|Одобрить|Отклонить|Закрыть|Вернуть.*|Сохранить|Применить)$/}).first();
    console.log('dlg buttons', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-dialog-overlay vaadin-button, vaadin-confirm-dialog-overlay vaadin-button')].map(b=>b.innerText.trim()))));
    if (process.env.NOCONFIRM !== '1') { await ok.click({timeout:5000}).catch(e=>console.log('confirm click fail')); await page.waitForTimeout(3000); }
    console.log('NOTES2', JSON.stringify(await notes(page)));
    await shot('act-'+tag+'-after');
  }
  console.log('cells', JSON.stringify((await cells(page)).filter(c=>c.includes(rowText)||/^(Черновик|На рассмотрении|На доработке|Действует|Закрыт|Отклонен|Отклонён)/.test(c)).slice(0,10)));
}
await ctx.close();

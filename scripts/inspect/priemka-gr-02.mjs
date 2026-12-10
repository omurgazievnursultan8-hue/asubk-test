// Item 2: attach two PDFs to gov decision 97. Usage: node ... [pdf|tab|upload|check]
import { chromium } from 'playwright-core';
import fs from 'fs';
const BASE = 'https://fkftest.okmot.kg/';
const mode = process.argv[2] || 'tab';
const F1 = '.auth/priemka/files/Постановление-ПР-1012-01.pdf', F2 = '.auth/priemka/files/Приложение-ПР-1012-01.pdf';
const ctx = await chromium.launchPersistentContext('.auth/profile-pr-admin', { channel:'chrome', headless:true, ignoreHTTPSErrors:true, viewport:{width:1920,height:1080}, acceptDownloads:true });
const page = ctx.pages()[0] || await ctx.newPage();
const shot = n => page.screenshot({ path:`.auth/priemka/gr-02-${n}.png` });
if (mode==='pdf') {
  fs.mkdirSync('.auth/priemka/files',{recursive:true});
  for (const [f,t] of [[F1,'Постановление № ПР-1012-01 от 10.12.2026 — тестовый документ приёмки'],[F2,'Приложение к постановлению ПР-1012-01']]) {
    await page.setContent(`<html><body style="font-family:sans-serif;font-size:20px"><p>${t}</p></body></html>`); await page.pdf({path:f, format:'A4'});
  }
  console.log(fs.readdirSync('.auth/priemka/files').map(f=>f+' '+fs.statSync('.auth/priemka/files/'+f).size));
  await ctx.close(); process.exit(0);
}
await page.goto(BASE+'gov-decisions/97',{waitUntil:'networkidle'}); await page.waitForTimeout(3500);
if (new URL(page.url()).pathname.startsWith('/login')) { await page.fill('input[name=username]','pr-admin'); await page.fill('input[name=password]','Priemka-2026'); await page.keyboard.press('Enter'); await page.waitForTimeout(5000); await page.goto(BASE+'gov-decisions/97',{waitUntil:'networkidle'}); await page.waitForTimeout(3500); }
console.log('URL', page.url());
await page.locator('vaadin-tab').filter({hasText:'Документы'}).click(); await page.waitForTimeout(2000);
const dump = () => page.evaluate(() => ({
  btn: [...document.querySelectorAll('vaadin-button,vaadin-upload')].filter(b=>b.offsetParent&&!b.closest('[slot=drawer]')).map(b=>b.localName+':'+((b.innerText||b.getAttribute('aria-label')||'').trim().replace(/\n/g,' '))+(b.hasAttribute('disabled')?'[off]':'')),
  cells: [...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.trim().replace(/\s+/g,' ')).filter(Boolean),
  fields: [...document.querySelectorAll('vaadin-text-field,vaadin-checkbox,vaadin-combo-box,vaadin-select,jmix-value-picker,vaadin-text-area')].filter(e=>e.offsetParent).map(e=>`${e.localName}|${e.label}|${e.value??e.checked}`),
  links: [...document.querySelectorAll('a')].filter(a=>a.offsetParent&&!a.closest('[slot=drawer]')).map(a=>a.innerText.trim()+'->'+a.getAttribute('href')),
}));
console.log('TAB', JSON.stringify(await dump())); await shot('tab');
const dlg = () => page.locator('vaadin-dialog-overlay');
const openDlg = async () => { await page.locator('vaadin-button').filter({hasText:'Загрузить PDF'}).first().click(); await page.waitForTimeout(1500); };
if (mode==='probe') {
  await openDlg(); await shot('dialog');
  await page.locator('vaadin-combo-box').filter({has:page.locator('label:text-is("Тип документа")')}).first().click(); await page.waitForTimeout(1200);
  console.log('TYPES', JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(e=>e.innerText.trim()))));
  await shot('dialog-types');
  await page.keyboard.press('Escape'); await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{});
}
if (mode==='upload') {
  const items = [[F1,true],[F2,false]];
  for (const [f,main] of items) {
    await openDlg();
    await page.locator('input[type=file]').first().setInputFiles(f); await page.waitForTimeout(2500);
    const combo = page.locator('vaadin-combo-box').filter({has:page.locator('label:text-is("Тип документа")')}).first();
    await combo.click(); await page.waitForTimeout(800);
    const want = main ? process.env.T1 : process.env.T2;
    if (want) await page.locator('vaadin-combo-box-item').filter({hasText:want}).first().click(); else await page.keyboard.press('Escape');
    const cb = page.locator('vaadin-checkbox').filter({has:page.locator('label:text-is("Основной")')}).first();
    const checked = await cb.evaluate(e=>e.checked); if (checked !== main) await cb.click();
    await page.waitForTimeout(500); await shot('dialog-filled-'+(main?'1':'2'));
    console.log('DLG', JSON.stringify(await dump()));
    await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last().click(); await page.waitForTimeout(3000);
    console.log('after', f, JSON.stringify((await dump()).cells), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
    await shot('after-'+(main?'1':'2'));
  }
}
if (mode==='upload' || mode==='main') {
  console.log('GRID before', JSON.stringify((await dump()).cells.slice(7)));
  await page.locator('vaadin-grid-cell-content').filter({hasText:'Постановление-ПР-1012-01.pdf'}).first().click(); await page.waitForTimeout(1000);
  console.log('BTN sel', JSON.stringify((await dump()).btn.slice(0,6)));
  await shot('row-selected');
  await page.locator('vaadin-button').filter({hasText:'Сделать основным'}).first().click(); await page.waitForTimeout(2500);
  console.log('after main', JSON.stringify((await dump()).cells.slice(7)), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
  await shot('main-set');
  await page.locator('vaadin-button').filter({hasText:/^\s*OK\s*$/}).last().click(); await page.waitForTimeout(3000);
  console.log('saved ->', page.url(), JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText))));
  await shot('saved');
}
if (mode==='check') {
  console.log('GRID', JSON.stringify((await dump()).cells.slice(7))); await shot('reopened');
  for (const name of ['Постановление-ПР-1012-01.pdf','Приложение-ПР-1012-01.pdf']) {
    await page.locator('vaadin-grid-cell-content').filter({hasText:name}).first().click(); await page.waitForTimeout(800);
    console.log(name, 'BTN states', JSON.stringify((await dump()).btn.slice(2,6)));
    for (const b of ['Просмотреть']) {
      const pdl = page.waitForEvent('download',{timeout:7000}).catch(()=>null);
      const ppg = ctx.waitForEvent('page',{timeout:7000}).catch(()=>null);
      await page.locator('vaadin-button').filter({hasText:b}).first().click();
      const [dl, np] = await Promise.all([pdl, ppg]);
      await page.waitForTimeout(1500);
      if (dl) { const path='.auth/priemka/files/dl-'+dl.suggestedFilename(); await dl.saveAs(path); console.log(name,b,'DOWNLOAD',dl.suggestedFilename(), fs.statSync(path).size,'bytes', fs.readFileSync(path).slice(0,5).toString()); }
      else if (np) { await np.waitForLoadState().catch(()=>{}); console.log(name,b,'NEWTAB',np.url()); await np.screenshot({path:`.auth/priemka/gr-02-open-${name.slice(0,4)}-${b}.png`}); await np.close(); }
      else { console.log(name,b,'in-page; dialog:', JSON.stringify(await page.evaluate(()=>(document.querySelector('vaadin-dialog-overlay')?.innerText||'').slice(0,200)))); await shot('view-'+name.slice(0,4)+'-'+b); 
        const frames = await page.evaluate(()=>[...document.querySelectorAll('iframe,object,embed')].map(e=>e.src||e.data)); console.log('frames', JSON.stringify(frames));
        await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click({timeout:3000}).catch(()=>{}); await page.waitForTimeout(800); }
    }
  }
  await page.locator('vaadin-button').filter({hasText:/^\s*Отмена\s*$/}).last().click().catch(()=>{});
}
await ctx.close();

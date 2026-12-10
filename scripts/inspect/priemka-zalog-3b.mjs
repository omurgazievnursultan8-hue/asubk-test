import {open,go,dump,shot,pickerBtn} from './priemka-a2-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN||'pr-kurzalog');
const txt=()=>page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
await go(page,'loan-collateral-items/111');
await page.getByText(/Документы \d/).first().click(); await page.waitForTimeout(2000);
if(process.env.READONLY){console.log('DOCS',(await txt()).match(/Досье документов.{0,300}/)?.[0]);await ctx.close();process.exit(0);}
await page.getByRole('button',{name:'Прикрепить файл'}).first().click(); await page.waitForTimeout(2000);
await shot(page,'zalog','3b-docs-add');
const d2=await dump(page); console.log(JSON.stringify(d2.fields),d2.btns.join(','),d2.dlg);
const inp=page.locator('input[type=file]');
console.log('file inputs',await inp.count());
await pickerBtn(page,'Тип документа',0);
console.log(await page.evaluate(()=>[...document.querySelectorAll('vaadin-grid-cell-content')].map(e=>e.innerText.replace(/\s+/g,' ').trim()).filter(Boolean).slice(0,80)));
await shot(page,'zalog','3b-types');
await page.locator('vaadin-grid-cell-content').filter({hasText:/^Бизнес план$/}).last().click(); await page.waitForTimeout(500);
await page.getByRole('button',{name:'Выбрать'}).last().click(); await page.waitForTimeout(1500);
await shot(page,'zalog','3b-pre-upload');
const [fc]=await Promise.all([page.waitForEvent('filechooser'),page.getByRole('button',{name:'Загрузить'}).first().click()]); await fc.setFiles('.auth/priemka/files/Постановление-ПР-1012-01.pdf'); await page.waitForTimeout(3500); await shot(page,'zalog','3b-uploaded');
console.log('AFTER UPLOAD',(await dump(page)).notif);
await page.getByRole('button',{name:'OK',exact:true}).last().click(); await page.waitForTimeout(2500);
await go(page,'loan-collateral-agreements/83');
const d3=await dump(page); console.log('AGBTNS',d3.btns.join(','));
console.log((await txt()).slice(560,2000));
await shot(page,'zalog','3b-ag-after-doc');
if(await inp.count()){ await inp.last().setInputFiles('.auth/priemka/files/Постановление-ПР-1012-01.pdf'); await page.waitForTimeout(3000); await shot(page,'zalog','3b-docs-uploaded'); console.log(JSON.stringify((await dump(page)).fields),(await dump(page)).btns.join(','));}
await ctx.close();

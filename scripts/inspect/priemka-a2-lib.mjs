import { chromium } from 'playwright-core';
export const BASE='https://fkftest.okmot.kg/';
export async function open(login){
  const pw = login==='admin'?'admin':'Priemka-2026';
  const dir = login==='admin' ? '.auth/profile-a2-admin' : '.auth/profile-'+login;
  const ctx = await chromium.launchPersistentContext(dir,{channel:'chrome',headless:true,ignoreHTTPSErrors:true,viewport:{width:1920,height:1080}});
  const page = ctx.pages()[0]||await ctx.newPage();
  await page.goto(BASE,{waitUntil:'networkidle',timeout:60000});
  if (page.url().includes('/login')) {
    await page.fill('input[name=username]',login); await page.fill('input[name=password]',pw);
    await Promise.all([page.waitForNavigation({waitUntil:'networkidle'}).catch(()=>{}), page.keyboard.press('Enter')]);
    await page.waitForTimeout(4000);
  }
  return {ctx,page};
}
export async function go(page,r){ await page.goto(BASE+r,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(2500); }
export const dump=(page)=>page.evaluate(()=>{
  const vis=e=>e.offsetParent!==null;
  const main=document.querySelector('vaadin-app-layout');
  const btns=[...document.querySelectorAll('vaadin-button,vaadin-menu-bar-button,vaadin-tab')].filter(b=>vis(b)&&!b.closest('[slot=drawer]')).map(b=>((b.innerText||b.getAttribute('title')||b.getAttribute('aria-label')||'?').trim().replace(/\s+/g,' '))+(b.hasAttribute('disabled')?'[off]':''));
  const fields=[...document.querySelectorAll('vaadin-text-field,vaadin-text-area,vaadin-combo-box,vaadin-select,vaadin-date-picker,vaadin-number-field,vaadin-big-decimal-field,vaadin-integer-field,jmix-value-picker,vaadin-checkbox,jmix-entity-combo-box,vaadin-email-field,vaadin-password-field,vaadin-multi-select-combo-box,vaadin-radio-group,vaadin-date-time-picker')].filter(vis).map(f=>(f.tagName.replace('VAADIN-','').toLowerCase())+':'+(f.label||'?')+'='+(f.value??'')+(f.readonly?'[ro]':'')+(f.disabled?'[off]':''));
  const dlg=[...document.querySelectorAll('vaadin-dialog-overlay,vaadin-confirm-dialog-overlay')].map(d=>d.innerText.replace(/\s+/g,' ').slice(0,300));
  const notif=[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText.replace(/\s+/g,' '));
  const grids=[...document.querySelectorAll('vaadin-grid')].filter(vis).map(g=>({rows:g.items?.length??g._effectiveSize,cols:[...g.querySelectorAll('vaadin-grid-column')].map(c=>c.header||c.path||'?').join('|')}));
  return {url:location.pathname,btns,fields,dlg,notif,grids,txt:(main?.innerText||'').replace(/\n+/g,' / ').slice(0,500)};
});
export async function shot(page,slug,name){ await page.screenshot({path:`.auth/priemka/${slug}/${name}.png`}); }
export async function pickerBtn(page,label,idx=0){
  await page.evaluate(([l,i])=>{const p=[...document.querySelectorAll('jmix-value-picker')].find(x=>x.label===l&&x.offsetParent);const b=[...p.querySelectorAll('vaadin-button,jmix-value-picker-button')];b[i].click();},[label,idx]);
  await page.waitForTimeout(2500);
}
// in an open lookup dialog: type into top-most visible filter text field, select first row, press Выбрать
export async function lookupPick(page,text,rowText){
  const inp=page.locator('input[placeholder*="Поиск"], input[placeholder*="Наименование"], input[placeholder*="поиск"], input[placeholder*="Найти"]').last();
  if(text){ await inp.fill(text); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);}
  const rows=page.locator('vaadin-grid-cell-content').filter({hasText:rowText||text||/./});
  await rows.last().click(); await page.waitForTimeout(500);
  await page.getByRole('button',{name:'Выбрать'}).last().click(); await page.waitForTimeout(1500);
}
export async function combo(page,label,txt,pick=true){
  await page.evaluate(l=>{const c=[...document.querySelectorAll('vaadin-combo-box')].find(x=>x.label===l&&x.offsetParent);c.querySelector('input').focus();c.querySelector('input').click();},label);
  await page.waitForTimeout(800);
  if(txt){await page.keyboard.type(txt); await page.waitForTimeout(700);}
  const opts=await page.evaluate(()=>[...document.querySelectorAll('vaadin-combo-box-item')].map(i=>i.innerText));
  if(pick){await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(1000);} else await page.keyboard.press('Escape');
  return opts;
}
export async function fill(page,label,val){
  await page.evaluate(([l,v])=>{const c=[...document.querySelectorAll('vaadin-text-field,vaadin-text-area,vaadin-big-decimal-field,vaadin-number-field,vaadin-integer-field,vaadin-date-picker')].find(x=>x.label===l&&x.offsetParent);const i=c.querySelector('input,textarea');i.focus();},[label,val]);
  await page.keyboard.press('Control+A'); await page.keyboard.type(val); await page.keyboard.press('Tab'); await page.waitForTimeout(300);
}

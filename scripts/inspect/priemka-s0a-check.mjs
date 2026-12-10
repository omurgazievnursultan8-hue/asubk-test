// node priemka-s0a-check.mjs <login> [pw] ; env ROUTES=a,b  CREATE=1 (opens "Создать" and checks lookups, then cancels)
import {open,BASE} from './priemka-s0a-lib.mjs';
const login=process.argv[2]; const pw=process.argv[3]||(login==='admin'?'admin':'Priemka-2026');
const {ctx,page}=await open(login,pw);
console.log('LOGIN',login,page.url());
const denied=()=>page.evaluate(()=>{const t=document.body.innerText+[...document.querySelectorAll('vaadin-notification-card')].map(e=>e.innerText).join(' ');return /Доступ запрещ|Access denied|Нет доступа|не найден|Not found|Ошибка/i.test(t)?(t.match(/(Доступ запрещ[^\n]*|Access denied[^\n]*|Нет доступа[^\n]*|Ошибка[^\n]*)/i)||['?'])[0]:''});
await page.goto(BASE,{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
const menu=await page.evaluate(async()=>{
  const drawer=document.querySelector('vaadin-app-layout [slot=drawer]'); if(!drawer) return ['NO DRAWER'];
  for(let k=0;k<4;k++){[...drawer.querySelectorAll('vaadin-side-nav-item')].forEach(i=>i.expanded=true);await new Promise(r=>setTimeout(r,300));}
  return [...drawer.querySelectorAll('a')].map(a=>a.innerText.trim().replace(/\s+/g,' ')+' -> '+a.getAttribute('href'));
});
console.log('MENU('+menu.length+'):'+menu.map(m=>m.replace(/\s+/g,' ')).join(' ; '));
for (const r of (process.env.ROUTES||'').split(',').filter(Boolean)) {
  await page.goto(BASE+r,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(2500);
  const info=await page.evaluate(()=>({url:location.pathname,rows:document.querySelector('vaadin-grid')?.items?.length??null,txt:(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / ').slice(0,160)}));
  console.log('ROUTE',r,JSON.stringify(info),'DENIED:',(await denied())||(info.txt?'':'BLANK-PAGE(no screen access)'));
  if (process.env.BTNS) console.log('  BUTTONS',JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('vaadin-button')].filter(b=>!b.closest('[slot=drawer]')&&b.offsetParent).map(b=>((b.innerText||b.getAttribute('title')||b.getAttribute('aria-label')||'?').trim())+(b.hasAttribute('disabled')?'[off]':'')))));
  if (process.env.SHOT) await page.screenshot({path:'.auth/priemka/step0/a/shot-'+login+'-'+r.replace(/\W/g,'_')+'.png'});
  if (process.env.CREATE) {
    const btn=page.getByRole('button',{name:process.env.CREATEBTN||'Создать',exact:true}).first();
    if (await btn.isVisible().catch(()=>false) && await btn.isEnabled().catch(()=>false)) {
      await btn.click(); await page.waitForTimeout(3000);
      console.log('  CREATE form url',page.url(),'DENIED:',await denied());
      const combos=await page.locator('vaadin-combo-box, jmix-entity-combo-box, jmix-value-picker').count();
      let n=0;
      for (let i=0;i<combos&&i<12;i++){
        const c=page.locator('vaadin-combo-box, jmix-entity-combo-box, jmix-value-picker').nth(i);
        const lab=await c.evaluate(e=>e.label||e.getAttribute('label')||'?').catch(()=>'?');
        await c.locator('input').first().click({timeout:2000}).catch(()=>{}); await page.waitForTimeout(700);
        const d=await denied(); if(d){console.log('  LOOKUP',lab,'DENIED',d);n++;}
        await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      }
      console.log('  lookups checked',Math.min(combos,12),'denied',n);
      await page.screenshot({path:`.auth/priemka/step0/a/chk-${login}-${r.replace(/\W/g,'_')}.png`});
      await page.getByRole('button',{name:'Отмена'}).first().click().catch(()=>{}); await page.waitForTimeout(800);
    } else console.log('  no Создать button');
  }
}
await ctx.close();

import {open,go,dump,shot} from './priemka-a2-lib.mjs';
const {ctx,page}=await open(process.env.LOGIN||'pr-kurzalog');
await go(page,process.env.ROUTE||'loan-collateral-monitoring');
await page.waitForTimeout(2000);
await shot(page,'zalog','6b-monitoring');
for(let k=0;k<70;k+=5){await page.evaluate(k=>{const g=document.querySelector('vaadin-grid');g&&g.scrollToIndex(k)},k);await page.waitForTimeout(250);const tt=await page.evaluate(()=>document.body.innerText);if(/П-017|досрочн/i.test(tt)){console.log('HIT at',k,tt.match(/.{200}(П-017|досрочн).{300}/s)?.[0].replace(/\n+/g,' / '));break;}}
const t=await page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / '));
const i=t.indexOf('П-017'); console.log('len',t.length,'idx',i); console.log(i>=0?t.slice(Math.max(0,i-300),i+600):t.slice(500,1800));
await ctx.close();

import { open, BASE, main } from './priemka-g-lib.mjs';
const {ctx,page} = await open('admin');
for (const r of ['loan-applicants/59','analysis-packages','financial-analyses','financial-analysis','analysis-requests','analysis','analysis-reports','borrower-analysis','reporting-statements','analysis-conclusions','analysis-methodologies']) {
  await page.goto(BASE+r,{waitUntil:'networkidle'}).catch(()=>{}); await page.waitForTimeout(2000);
  const tabs = await page.evaluate(()=>[...document.querySelectorAll('vaadin-tab')].map(t=>t.innerText.trim()).join(' | '));
  console.log('ROUTE',r,'->',(await main(page)).slice(0,100).replace(/\s+/g,' '),'| TABS',tabs);
}
await ctx.close();

import {open,go,dump,shot} from './priemka-a2-lib.mjs';
const {ctx,page}=await open('pr-inspektor');
await go(page,'classification/showcase');
const grid=page.locator('vaadin-grid').first();
for(const id of (process.env.IDS||'57,38,60').split(',')){
  await page.evaluate(()=>{});
  for(let i=0;i<40;i+=3){
    await grid.evaluate((g,k)=>g.scrollToIndex(k),i); await page.waitForTimeout(300);
    const cell=page.locator('vaadin-grid-cell-content').filter({hasText:new RegExp('^'+id+' · ')}).first();
    if(await cell.count()){
      const box=await cell.boundingBox();
      // click the 2nd column cell in the same row
      await page.mouse.click(700,box.y+box.height/2); await page.waitForTimeout(2500);
      const t=await page.evaluate(()=>(document.querySelector('main, vaadin-app-layout')?.innerText||'').replace(/\n+/g,' / ').slice(300,1900));
      console.log('ID',id,'DETAIL',t.slice(0,1500));
      await shot(page,'klassifikatsiya','1b-detail-'+id);
      await page.keyboard.press('Escape'); await page.waitForTimeout(800);
      break;
    }
  }
}
await ctx.close();

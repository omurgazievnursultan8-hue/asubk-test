import { open, BASE, cells, buttons, fields, main } from './priemka-s0b-lib.mjs';
const login = process.argv[2] || 'pr-kadrovik';
const {ctx,page} = await open('admin');
await page.goto(BASE+'datatl/entity-inspector',{waitUntil:'networkidle'}); await page.waitForTimeout(2500);
const cb = page.locator('vaadin-combo-box').first();
await cb.locator('input').fill('User'); await page.waitForTimeout(1500);
await page.locator('vaadin-combo-box-item').filter({hasText:/^User \(User\)/}).first().click(); await page.waitForTimeout(2500);
let cell;
await page.locator('vaadin-grid-sorter').first().click(); await page.waitForTimeout(1500); await page.locator('vaadin-grid-sorter').first().click(); await page.waitForTimeout(2500);
for (let i=0;i<300;i+=6){ cell = page.locator('vaadin-grid-cell-content').filter({hasText:new RegExp('^'+login+'$')}).first(); if (await cell.isVisible().catch(()=>false)) break; await page.evaluate(k=>document.querySelector('vaadin-grid').scrollToIndex(k),i); await page.waitForTimeout(300); }
await cell.dblclick(); await page.waitForTimeout(3500);
console.log(page.url()); console.log('F',await fields(page)); console.log('B',await buttons(page));
await page.screenshot({path:'.auth/priemka/step0/b/ei2.png',fullPage:true});
await ctx.close();

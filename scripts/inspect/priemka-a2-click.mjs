// node priemka-a2-click.mjs login route "button text" [slug]  -> click and dump
import {open,go,dump,shot} from './priemka-a2-lib.mjs';
const [login,route,btn,slug='zalog']=process.argv.slice(2);
const {ctx,page}=await open(login);
await go(page,route);
await page.getByRole('button',{name:btn}).first().click();
await page.waitForTimeout(3000);
console.log(JSON.stringify(await dump(page),null,1));
await shot(page,slug,'click-'+login+'-'+btn.replace(/\W/g,'_'));
await ctx.close();

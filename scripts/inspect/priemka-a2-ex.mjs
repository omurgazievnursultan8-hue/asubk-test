// node priemka-a2-ex.mjs login route [slug]
import {open,go,dump,shot} from './priemka-a2-lib.mjs';
const [login,route,slug='zalog']=process.argv.slice(2);
const {ctx,page}=await open(login);
await go(page,route);
console.log(JSON.stringify(await dump(page),null,1));
await shot(page,slug,'ex-'+login+'-'+route.replace(/\W/g,'_'));
await ctx.close();

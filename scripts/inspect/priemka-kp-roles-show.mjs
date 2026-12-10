// show roles of users. node ... <login>...
import { open, BASE, cells } from './priemka-kp-lib.mjs';
const { ctx, page } = await open('admin');
for (const l of process.argv.slice(2)) {
  await page.goto(BASE + 'sec/role-assignment/' + l, { waitUntil: 'networkidle' }); await page.waitForTimeout(3000);
  const c = (await cells(page)).filter(x => !/^(UI|UI, API|Код роли|Название роли|Область действия)$/.test(x));
  console.log(l, JSON.stringify(c));
}
await ctx.close();

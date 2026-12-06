import {test,expect} from '@playwright/test';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {start,go,choose,game,hr} from './helpers.js';
const sizes=[[1440,900],[1024,768],[844,390],[390,844],[360,740],[320,640]];
for(const [width,height] of sizes)test(`layout and interaction ${width}x${height}`,async({page},testInfo)=>{
  await page.setViewportSize({width,height});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page,`SIZE-${width}`);await expect(page.locator('#world')).toBeVisible();
  await page.screenshot({path:testInfo.outputPath('game.png')});
  const overflow=()=>page.evaluate(()=>({body:document.documentElement.scrollWidth>innerWidth+1,dialog:document.querySelector('#dialog').scrollWidth>document.querySelector('#dialog').clientWidth+2}));
  expect((await overflow()).body).toBe(false);
  await go(page);await expect(page.getByRole('heading',{name:'İki filtre, dört kişi'})).toBeVisible();expect((await overflow()).dialog).toBe(false);await page.screenshot({path:testInfo.outputPath('decision.png')});
  await choose(page,'C');await page.getByRole('button',{name:'Göreve dön',exact:true}).click();
  await page.goto(hr);await page.getByRole('button',{name:'A',exact:true}).click();await expect(page.locator('.session-strip')).toContainText('15 / 15');
  expect((await overflow()).body).toBe(false);await page.screenshot({path:testInfo.outputPath('hr.png'),fullPage:true});
  await page.getByRole('button',{name:'Karar dosyası',exact:true}).click();await page.getByRole('button',{name:'İki filtre, dört kişi kararını incele',exact:true}).click();await expect(page.locator('#content')).toContainText('Bedel / karşıt kanıt');expect((await overflow()).body).toBe(false);expect(errors).toEqual([]);
});
test('touch joystick moves rover and releases cleanly',async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const page=await context.newPage();await start(page,'TOUCH');
  const before=await page.evaluate(()=>S09Inspect().position);const box=await page.locator('#joystick').boundingBox();
  const client=await context.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width*.83,y:box.y+box.height*.5}]});await page.waitForTimeout(450);
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const after=await page.evaluate(()=>S09Inspect().position);expect(after.x).toBeGreaterThan(before.x+.6);await page.waitForTimeout(180);expect((await page.evaluate(()=>S09Inspect().position)).x).toBeCloseTo(after.x,1);
  await go(page);await page.locator('input[value="B"]').tap();await page.getByRole('button',{name:'Kararı uygula',exact:true}).tap();await expect(page.getByRole('heading',{name:'Plan uygulanıyor'})).toBeVisible();await context.close();
});
test('reduced motion freezes work without hiding content or blocking movement',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await start(page);expect(await page.evaluate(()=>S09Inspect().reduced)).toBe(true);const before=await page.evaluate(()=>S09Inspect().work);await page.waitForTimeout(250);expect(await page.evaluate(()=>S09Inspect().work)).toEqual(before);await go(page);await expect(page.locator('#reason')).toBeVisible();
});
test('offline file:// artifacts load and play without external requests',async({page})=>{
  const external=[];page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});
  await page.goto(pathToFileURL(resolve('releases/v11.0.0/SINYAL09_V11_ADAY_OYUNU.html')).href);
  await page.getByRole('button',{name:'Önce alıştırma yap'}).click();await page.getByRole('button',{name:'Alıştırmaya geç'}).click();await go(page);await choose(page,'A');await expect(page.getByRole('heading',{name:'Alıştırma tamamlandı'})).toBeVisible();
  await page.goto(pathToFileURL(resolve('releases/v11.0.0/SINYAL09_V11_IK_PANELI.html')).href);await page.getByRole('button',{name:'B',exact:true}).click();await expect(page.locator('.session-strip')).toContainText('15 / 15');expect(external).toEqual([]);
});

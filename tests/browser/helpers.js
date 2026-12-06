import {expect} from '@playwright/test';
export const game='/releases/v11.0.0/SINYAL09_V11_ADAY_OYUNU.html';
export const hr='/releases/v11.0.0/SINYAL09_V11_IK_PANELI.html';
export async function start(page,code='E2E-TEST'){
  await page.goto(game);await page.getByLabel('Aday kodu',{exact:false}).fill(code);
  await page.getByRole('button',{name:'Yeni göreve başla',exact:true}).click();await page.getByRole('button',{name:'Görevi başlat',exact:true}).click();
  await page.getByRole('button',{name:'Sinematiği geç'}).click();await expect(page.locator('#menu')).toBeHidden();
}
export async function go(page){
  await page.getByRole('button',{name:'Günlük',exact:true}).click();await page.getByRole('button',{name:'Sıradaki konsola git',exact:true}).last().click();
  await expect.poll(()=>page.evaluate(()=>window.S09Inspect().routeLength),{timeout:18000}).toBe(0);
  await expect(page.locator('#interact-button')).toBeEnabled();await page.locator('#interact-button').click();
}
export async function choose(page,option='A',reason=''){
  await page.locator(`input[name="decision"][value="${option}"]`).check();if(reason)await page.locator('#reason').fill(reason);
  await page.getByRole('button',{name:'Kararı uygula',exact:true}).click();
  if(await page.getByRole('button',{name:'Plan değişikliğini onayla',exact:true}).isVisible())await page.getByRole('button',{name:'Plan değişikliğini onayla',exact:true}).click();
}
export async function readDownload(download){const stream=await download.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);return Buffer.concat(chunks).toString('utf8');}

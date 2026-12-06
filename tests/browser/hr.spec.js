import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {syntheticSession} from '../../src/synthetic.js';
import {seal} from '../../src/session.js';
import {hr,readDownload} from './helpers.js';
async function upload(page,data,selector='#report-file'){await page.locator(selector).setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(typeof data==='string'?data:JSON.stringify(data))});}
test('HR rejects corrupt data and does not leave stale interpretation visible',async({page})=>{
  await page.goto(hr);await page.getByRole('button',{name:'A',exact:true}).click();await expect(page.locator('.session-strip')).toBeVisible();await upload(page,'{bad');await expect(page.locator('#content')).toContainText('Bu kayıt yorumlanamaz');await expect(page.locator('.session-strip')).toHaveCount(0);
  const bad=await seal(syntheticSession('A'));bad.payload.events[0].data.information.base='altered';await upload(page,bad);await expect(page.locator('#content')).toContainText('özeti uyuşmuyor');await expect(page.locator('.session-strip')).toHaveCount(0);
});
test('reason markup is escaped and reviewer notes persist and export',async({page})=>{
  const session=syntheticSession('A');session.events.find(e=>e.type==='decision').data.reason='<img src=x onerror="window.injected=true">';
  await page.goto(hr);await upload(page,await seal(session));await page.getByRole('button',{name:'Karar dosyası',exact:true}).click();await page.getByRole('button',{name:'İki filtre, dört kişi kararını incele'}).click();await expect(page.locator('.quote')).toContainText('<img');expect(await page.evaluate(()=>window.injected)).toBeUndefined();await expect(page.locator('#content img')).toHaveCount(0);
  await page.getByRole('button',{name:'Mülakat notları',exact:true}).click();await page.locator('#review-notes').fill('Bağlamı görüşmede doğrula.');await expect(page.locator('#note-status')).toContainText('kaydedildi');
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'İncelemeyi indir'}).click();const review=JSON.parse(await readDownload(await pending));expect(review.notes).toBe('Bağlamı görüşmede doğrula.');expect(review.sourceSessionId).toBe(session.sessionId);
  await page.reload();await upload(page,await seal(session));await page.getByRole('button',{name:'Mülakat notları',exact:true}).click();await expect(page.locator('#review-notes')).toHaveValue('Bağlamı görüşmede doğrula.');
});
test('legacy report opens with explicit incompatibility notice',async({page})=>{
  await page.goto(hr);await upload(page,await readFile('sinyal_09_ilk_surum/SINYAL09_V100_ORNEK_SENTETIK_OTURUM.json','utf8'));await expect(page.locator('#content')).toContainText('V10.0 arşiv görünümü');await expect(page.locator('#content')).toContainText('karşılaştırması üretilmez');await expect(page.locator('.session-strip')).toHaveCount(0);
});
test('side by side review checks session kind and repeat before comparison',async({page})=>{
  await page.goto(hr);await upload(page,await seal(syntheticSession('A')));await page.getByRole('button',{name:'İki oturumu incele'}).click();const repeat=syntheticSession('B');repeat.attempt=2;await upload(page,await seal(repeat),'#compare-file');await expect(page.locator('#content')).toContainText('Karşılaştırma açılmadı');await expect(page.locator('.comparison')).toHaveCount(0);
  await upload(page,await seal(syntheticSession('B')),'#compare-file');await expect(page.locator('.comparison article')).toHaveCount(2);await expect(page.locator('#content')).toContainText('psikometrik geçerlik kanıtı değildir');
});

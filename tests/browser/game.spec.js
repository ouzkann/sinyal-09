import {test,expect} from '@playwright/test';
import {SCENARIOS,PUZZLES} from '../../src/story.js';
import {parseReport} from '../../src/session.js';
import {start,go,choose,readDownload,game,hr} from './helpers.js';
for(const option of ['A','B','C'])test(`full four-sector route ${option}: puzzles, revision, export and HR import`,async({page},testInfo)=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page,'UI-'+option);
  for(let i=0;i<SCENARIOS.length;i++){
    const scene=SCENARIOS[i];
    if(i&&scene.stage!==SCENARIOS[i-1].stage){await go(page);await page.getByRole('button',{name:'Geçidi kullan',exact:true}).click();}
    await go(page);
    if(scene.puzzle){
      if(option==='B')await page.getByRole('button',{name:'Ekip yardımıyla tamamla'}).click();
      else{const puzzle=PUZZLES[scene.puzzle];for(const key of puzzle.answer)await page.getByRole('button',{name:puzzle.buttons[key],exact:true}).click();}
    }
    await expect(page.getByRole('heading',{name:scene.title,exact:true})).toBeVisible();
    await expect(page.locator('#confirm-decision')).toBeDisabled();
    const selected=scene.id==='transmit'&&option!=='C'?(option==='A'?'C':'A'):option;
    await choose(page,selected,i===14?'Yeni kanal bilgisiyle planı gözden geçirdim.':'');
    if(i<14)await page.getByRole('button',{name:'Göreve dön',exact:true}).click();
  }
  await expect(page.getByRole('heading',{name:'Bir yanıt geldi.'})).toBeVisible();
  const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'Karar dosyasını indir',exact:true}).click();
  const first=await readDownload(await downloaded);const report=await parseReport(first);expect(report.validation.ok).toBe(true);expect(report.validation.complete).toBe(true);expect(report.validation.count).toBe(15);
  const again=page.waitForEvent('download');await page.getByRole('button',{name:'Karar dosyasını indir',exact:true}).click();expect(await readDownload(await again)).toBe(first);
  await page.screenshot({path:testInfo.outputPath('ending.png')});
  await page.goto(hr);await page.locator('#report-file').setInputFiles({name:'synthetic-ui.json',mimeType:'application/json',buffer:Buffer.from(first)});
  await expect(page.locator('#import-status')).toContainText('tutarlı');await expect(page.locator('.session-strip')).toContainText('15 / 15');
  await page.getByRole('button',{name:'Karar dosyası',exact:true}).click();await expect(page.locator('tbody tr')).toHaveCount(15);
  await page.getByRole('button',{name:'Son iletim kararını incele',exact:true}).click();await expect(page.locator('#content')).toContainText('Yeni kanal bilgisiyle');
  expect(errors).toEqual([]);
});
test('practice does not overwrite assessment or increment attempts',async({page})=>{
  await start(page);await go(page);await choose(page,'B');await page.getByRole('button',{name:'Göreve dön',exact:true}).click();
  await page.getByRole('button',{name:'Duraklat ve ayarlar'}).click();await page.getByRole('button',{name:'Ana menü',exact:true}).click();
  const before=await page.evaluate(()=>({save:localStorage.getItem('s09:v11:assessment'),attempt:localStorage.getItem('s09:v11:attempt:E2E-TEST')}));
  await page.getByRole('button',{name:'Önce alıştırma yap'}).click();await page.getByRole('button',{name:'Alıştırmaya geç'}).click();await go(page);await choose(page,'C');await page.getByRole('button',{name:'Ana menüye dön'}).click();
  const after=await page.evaluate(()=>({save:localStorage.getItem('s09:v11:assessment'),attempt:localStorage.getItem('s09:v11:attempt:E2E-TEST')}));expect(after).toEqual(before);
  await page.getByRole('button',{name:'Kaldığın yerden devam'}).click();expect(await page.evaluate(()=>S09Inspect().decisions)).toBe(1);
});
test('real localStorage restores an unfinished choice and optional reason after reload',async({page})=>{
  await start(page);await go(page);await page.locator('input[value="C"]').check();await page.locator('#reason').fill('Yeniden açınca burada olmalı.');
  await page.reload();await page.getByRole('button',{name:'Kaldığın yerden devam'}).click();await expect(page.locator('input[value="C"]')).toBeChecked();await expect(page.locator('#reason')).toHaveValue('Yeniden açınca burada olmalı.');
  await choose(page,'C');await page.getByRole('button',{name:'Göreve dön',exact:true}).click();await page.reload();await page.getByRole('button',{name:'Kaldığın yerden devam'}).click();expect(await page.evaluate(()=>S09Inspect().decisions)).toBe(1);
});
test('keyboard movement, no false interaction, NPC clocks and modal focus',async({page})=>{
  await start(page);await expect(page.locator('#interact-button')).toBeDisabled();const before=await page.evaluate(()=>S09Inspect());
  await page.locator('#world').focus();await page.keyboard.down('d');await page.waitForTimeout(350);await page.keyboard.up('d');expect((await page.evaluate(()=>S09Inspect())).position.x).toBeGreaterThan(before.position.x+.4);
  await page.getByRole('button',{name:'Ekip',exact:true}).click();await page.getByRole('button',{name:'Ece Güvenlik ve yaşam desteği'}).click();const clocks=await page.evaluate(()=>S09Inspect().work);await page.waitForTimeout(350);const after=await page.evaluate(()=>S09Inspect());expect(after.work.ece).toBe(clocks.ece);expect(after.work.mert).toBeGreaterThan(clocks.mert);expect(after.talking).toBe('ece');
  for(let i=0;i<9;i++)await page.keyboard.press('Tab');expect(await page.evaluate(()=>document.querySelector('#dialog').contains(document.activeElement))).toBe(true);
  await page.getByRole('button',{name:'İşine dönebilirsin'}).click();await page.waitForTimeout(200);expect((await page.evaluate(()=>S09Inspect().work)).ece).toBeGreaterThan(clocks.ece);
  expect(await page.locator('#stage').innerText()).not.toMatch(/E ile etkileşim|hedef oku/);
});
test('corrupt save is retained and storage failure is visible',async({page})=>{
  await page.goto(game);await page.evaluate(()=>localStorage.setItem('s09:v11:assessment','{broken'));await page.reload();await expect(page.locator('#menu-error')).toContainText('korunuyor');expect(await page.evaluate(()=>localStorage.getItem('s09:v11:assessment'))).toBe('{broken');await expect(page.locator('#resume-button')).toBeHidden();
  await page.addInitScript(()=>{Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError');};});await start(page,'NO-STORAGE');await expect(page.locator('#storage-warning')).toBeVisible();
});

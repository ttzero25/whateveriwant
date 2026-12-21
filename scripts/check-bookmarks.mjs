import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {bookmarkKey} from '../web/bookmark-store.js';

const base=process.argv[2]||'http://127.0.0.1:4173/';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:320,height:844},reducedMotion:'reduce'});
 page.setDefaultTimeout(7000);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const saved=page.locator('#bookmark-results .research-item');
 const count=page.locator('.bookmarks-link .nav-count');
 const savedTitles=[];
 for(const [route,feed] of [['research','ai'],['robotics-security','robotics'],['network-security','network']]){
  await page.goto(`${base}#/${route}`);
  const card=page.locator(`#${feed}-feed .research-item`).first();
  if(feed==='ai')await page.locator('[data-preset=featured]').click();
  if(feed==='network')await page.locator('#network-feed #feed-kind').selectOption('conference');
  savedTitles.push(await card.locator('h3').innerText());
  await card.locator('.bookmark-toggle').click();
  assert.equal(await count.innerText(),String(savedTitles.length));
 }
 await page.route(/\/(research|robotics-security|network-security)\.json/,route=>route.abort());
 await page.goto(base+'#/bookmarks');await page.reload();await saved.first().waitFor();
 assert.deepEqual((await saved.locator('h3').allInnerTexts()).sort(),savedTitles.sort());
 assert.equal(await saved.locator('.paper-concept').count(),1);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const download=page.waitForEvent('download');await page.locator('#export-bookmarks').click();
 const backup=await readFile(await (await download).path());
 await saved.first().locator('.bookmark-toggle').click();assert.equal(await saved.count(),2);
 const upload=async buffer=>page.locator('#bookmark-file').setInputFiles({name:'bookmarks.json',mimeType:'application/json',buffer});
 await upload(backup);await saved.nth(2).waitFor();assert.equal(await saved.count(),3);
 const invalid=JSON.parse(backup);invalid.entries[0].url='javascript:alert(1)';
 await upload(Buffer.from(JSON.stringify(invalid)));await page.getByText('올바른 북마크 백업 파일이 아닙니다.').waitFor();
 await page.reload();await saved.nth(2).waitFor();assert.equal(await saved.count(),3);
 const legacy=['news:https://arxiv.org/abs/2608.24191','news:https://arxiv.org/abs/0000.00000'];
 await page.evaluate(([key,ids])=>localStorage.setItem(key,JSON.stringify(ids)),[bookmarkKey,legacy]);
 await page.reload();await page.locator('#bookmark-status').filter({hasText:'복원했습니다'}).waitFor();
 assert.equal(await saved.count(),2);
 assert.equal(await saved.locator('a[href="https://arxiv.org/abs/0000.00000"]').count(),1);
 const history=await page.evaluate(()=>fetch('./bookmark-history.json').then(response=>response.json()));
 if(history[legacy[0]])assert.match(await saved.first().locator('h3').innerText(),/Ghaib in Translation/);
 await page.unrouteAll();await page.goto(base+'#/research');await page.locator('[data-preset=featured]').click();
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};});
 const button=page.locator('.bookmark-toggle').first();await button.click();
 await page.locator('#ai-feed [role=alert]').waitFor();assert.equal(await button.getAttribute('aria-pressed'),'false');
 assert.equal(await count.innerText(),'2');assert.deepEqual(errors,[]);
 console.log('PASS: AI, ROS and network bookmarks survive feed loss, reloads, backup import, legacy recovery and failed writes.');
}finally{await browser.close();}

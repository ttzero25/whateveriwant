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
 const picks=page.locator('#recommended-papers .suggested-paper');
 await page.goto(base+'#/bookmarks');await page.locator('#discover-papers').waitFor();
 assert.equal(await picks.count(),0);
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
 await page.goto(base+'#/bookmarks');await picks.first().waitFor();
 await page.waitForFunction(()=>document.querySelectorAll('.suggested-paper').length===1);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const first=await picks.first().locator('h3').innerText();
 await page.locator('#next-papers').click();
 assert.notEqual(await picks.first().locator('h3').innerText(),first);
 await page.setViewportSize({width:1366,height:900});await picks.nth(2).waitFor();
 const titles=await picks.locator('h3').allInnerTexts();
 assert.equal(new Set([...titles,...savedTitles]).size,6);
 assert.match(await picks.first().locator('p').innerText(),/공통점/);
 await picks.first().locator('.bookmark-toggle').click();await saved.nth(3).waitFor();
 assert.equal(await count.innerText(),'4');
 assert.ok(!(await picks.locator('h3').allInnerTexts()).includes(titles[0]));
 await page.locator('[data-language=en]').click();await picks.first().waitFor();
 assert.match(await picks.first().locator('p').innerText(),/In common/);
 await saved.filter({hasText:titles[0]}).locator('.bookmark-toggle').click();
 await page.locator('[data-language=ko]').click();
 await page.setViewportSize({width:320,height:844});
 await page.route('**/documents.json*',route=>route.abort());
 await page.route('**/network-security.json*',route=>route.abort());
 await page.reload();await picks.first().waitFor();await page.locator('#retry-papers').waitFor();
 assert.equal(await saved.count(),3);
 await page.unroute('**/network-security.json*');await page.locator('#retry-papers').click();
 await page.locator('#recommendation-info').filter({hasText:'비교해'}).waitFor();
 assert.equal(await page.locator('#retry-papers').isVisible(),false);
 await page.route(/\/(research|robotics-security|network-security)\.json/,route=>route.abort());
 await page.goto(base+'#/bookmarks');await page.reload();await saved.first().waitFor();
 await page.locator('#retry-papers').waitFor();assert.equal(await picks.count(),0);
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
 await page.evaluate(key=>{
  const data=JSON.parse(localStorage.getItem(key));
  const [first,...remaining]=data.entries;
  localStorage.setItem(key,JSON.stringify({...data,entries:remaining}));
  window.remote=JSON.stringify({...data,entries:[first]});
  window.showOpenFilePicker=async()=>[{
   getFile:async()=>new File([window.remote],'bookmarks.json'),
   createWritable:async()=>({
    async write(value){this.value=value;if(window.conflict)window.remote+=' ';},
    async close(){window.remote=this.value;},async abort(){window.aborted=true;}
   })
  }];
 },bookmarkKey);
 await page.locator('[data-language=ko]').click();
 await page.locator('.bookmark-file-sync summary').click();
 await page.locator('#sync-bookmarks').click();
 await page.locator('#bookmark-status').filter({hasText:'브라우저에 1개, 백업 파일에 2개'}).waitFor();
 assert.equal(await saved.count(),3);
 assert.equal(await page.evaluate(()=>JSON.parse(window.remote).entries.length),3);
 await page.evaluate(()=>{window.remote='["conference:second-device"]';window.conflict=true;});
 await page.locator('#sync-bookmarks').click();
 await page.locator('#bookmark-status').filter({hasText:'병합을 완료하지 못했습니다'}).waitFor();
 assert.equal(await page.evaluate(()=>window.aborted&&window.remote==='["conference:second-device"] '),true);
 assert.equal(await saved.count(),3);
 const legacy=['news:https://arxiv.org/abs/2608.24191','news:https://arxiv.org/abs/0000.00000'];
 await page.evaluate(([key,ids])=>localStorage.setItem(key,JSON.stringify(ids)),[bookmarkKey,legacy]);
 await page.reload();await page.locator('#bookmark-status').filter({hasText:'복원했습니다'}).waitFor();
 assert.equal(await saved.count(),2);
 assert.equal(await saved.locator('a[href="https://arxiv.org/abs/0000.00000"]').count(),1);
 const history=await page.evaluate(()=>fetch('./bookmark-history.json').then(response=>response.json()));
 if(history[legacy[0]])assert.match(await saved.first().locator('h3').innerText(),/Ghaib in Translation/);
 await page.unrouteAll();await page.goto(base+'#/research');await page.locator('#retry').click();
 await page.locator('[data-preset=featured]').click();
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};});
 const button=page.locator('.bookmark-toggle').first();await button.click();
 await page.locator('#ai-feed [role=alert]').waitFor();assert.equal(await button.getAttribute('aria-pressed'),'false');
 assert.equal(await count.innerText(),'2');assert.deepEqual(errors,[]);
 console.log('PASS: personalized picks, responsive paging, save, retry, bookmark preservation, backups, legacy recovery and failed writes.');
}finally{await browser.close();}

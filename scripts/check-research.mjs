import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const featured=JSON.parse(await readFile('data/ai-papers.json','utf8'));
const base=process.argv[2]||'http://127.0.0.1:4173/';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},colorScheme:'light',reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'#/research');await page.waitForSelector('.research-item');
 assert.equal(await page.locator('#quick-links').count(),0);
 assert.equal(await page.locator('.research-link.active').count(),1);
 assert.equal(await page.locator('.research-source').count(),3);
 assert.equal(await page.locator('#feed-topic').inputValue(),'all');
 assert.equal(await page.locator('#ai-feed #research-results').count(),1);
 assert.equal(await page.locator('#conference-watch').count(),0);
 assert.equal(await page.locator('.research-source-latest li').count(),9);
 assert.equal((await page.locator('.research-link').innerText()).replace(/\s+/g,' '),'◉ AI Research Watch');
 await page.locator('[data-preset=featured]').click();
 assert.equal(await page.locator('#feed-kind').inputValue(),'featured');
 assert.equal(await page.locator('.paper-concept').count(),Math.min(24,featured.length));
 await page.locator('[data-preset=llm]').click();
 assert.equal(await page.locator('#feed-topic').inputValue(),'llm');
 assert.equal(await page.locator('#feed-kind').inputValue(),'papers');
 assert.ok(await page.locator('.research-item').count()>0);
 await page.locator('[data-preset=papers]').click();
 assert.equal(await page.locator('#feed-topic').inputValue(),'all');
 await page.locator('#feed-reset').click();

 for(const source of ['openai','anthropic','arxiv']){
  await page.locator('#feed-source').selectOption(source);
  assert.ok(await page.locator('.research-item').count()>0,source);
  assert.ok((await page.locator('.research-item-meta>span:first-child').allTextContents()).every(name=>name.toLowerCase()===source));
 }
 await page.locator('#feed-source').selectOption('all');
 await page.locator('#feed-search').fill('this-title-does-not-exist-xyz');assert.equal(await page.locator('.research-item').count(),0);
 await page.locator('#feed-search').fill('');
 await page.locator('#feed-topic').selectOption('security');
 await page.locator('#feed-kind').selectOption('conference');
 assert.ok(await page.locator('.research-item').count()>0);
 assert.ok((await page.locator('.research-item').evaluateAll(items=>items.map(i=>i.dataset.entryKind))).every(k=>k==='conference'));
 await page.screenshot({path:'.preview/research-light.png',fullPage:true});
 await page.locator('[data-language="en"]').click();await page.waitForSelector('.research-item');
 assert.match(await page.locator('h1').innerText(),/AI Research Watch/);
 await page.locator('#theme-toggle').click();
 for(const width of [390,320]){
  await page.setViewportSize({width,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await page.screenshot({path:'.preview/research-mobile.png',fullPage:true});
 await page.goto(base+'#/os/virtual-memory');await page.waitForSelector('.article');
 assert.equal(await page.locator('.research-link.active').count(),0);
 assert.deepEqual(errors,[]);
 const failure=await browser.newPage();await failure.route('**/research.json*',route=>route.abort());
 await failure.goto(base+'#/research');await failure.waitForSelector('#research-retry');
 await failure.unroute('**/research.json*');await failure.locator('#research-retry').click();await failure.waitForSelector('.research-item');
 console.log('PASS: sources, topics, periods, search, English, dark/mobile, quick-links removal, article navigation and load failure recovery.');
}finally{await browser.close();}

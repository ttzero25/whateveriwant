import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.argv[2]||'http://127.0.0.1:4173/';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},colorScheme:'light'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'#/research');await page.waitForSelector('.research-item');
 const data=await page.evaluate(()=>fetch('./research.json').then(r=>r.json()));
 assert.equal(data.conferences.length,5);
 assert.equal(await page.locator('.research-source-latest .research-tldr').count(),9);
 assert.equal(await page.locator('.research-item .research-tldr').count(),await page.locator('.research-item').count());
 for(const c of data.conferences){
  await page.locator('#feed-source').selectOption(c.id);
  assert.equal(await page.locator('.research-item').count(),c.items.length);
  assert.equal(await page.locator('.research-item .research-tldr').count(),c.items.filter(item=>item.tldr.ko||item.tldr.en).length);
  assert.deepEqual(await page.locator('.research-item h3 a').evaluateAll(as=>as.map(a=>a.textContent.replace(/ ↗$/,''))),[...c.items].sort((a,b)=>a.title.localeCompare(b.title,'en')).map(i=>i.title));
 }
 await page.locator('[data-preset=featured]').click();await page.locator('#feed-search').fill('잔차');
 assert.match(await page.locator('.research-item h3').first().innerText(),/Residual/);
 await page.locator('[data-language=en]').click();await page.waitForSelector('.research-item');
 assert.equal(await page.locator('#feed-search').inputValue(),'잔차');
 assert.equal(await page.locator('#feed-kind').inputValue(),'featured');
 assert.match(await page.locator('.research-item h3').first().innerText(),/Residual/);
 assert.match(await page.locator('.research-item .research-tldr').first().innerText(),/AI summary/);
 await page.locator('#feed-reset').click();
 assert.match(await page.locator('.research-item .research-tldr').first().innerText(),/Original excerpt/);
 await page.locator('[data-preset=featured]').click();
 assert.match(await page.locator('.research-item .research-tldr').first().innerText(),/AI summary/);
 await page.locator('#feed-reset').click();
 await page.locator('#feed-source').selectOption('icml');assert.equal(await page.locator('.research-item .summary-unavailable').count(),0);
 await page.locator('[data-language=ko]').click();await page.waitForSelector('.research-item');
 await page.screenshot({path:'.preview/research-summaries-desktop.png',fullPage:true});
 await page.locator('#theme-toggle').click();
 for(const width of [390,320]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await page.screenshot({path:'.preview/research-summaries-mobile.png',fullPage:true});
 await page.goto(base);await page.waitForSelector('.update-card');assert.equal(await page.locator('.update-card .research-tldr').count(),3);
 const translation=await browser.newPage({viewport:{width:320,height:844}});
 translation.on('pageerror',error=>errors.push(error.message));
 translation.setDefaultTimeout(7000);
 await translation.addInitScript(()=>{
  Object.defineProperty(window,'Translator',{value:{async create({targetLanguage}){
   return {async translate(){
    if(window.failTranslation)throw Error('unavailable');
    return targetLanguage==='ko'?'발췌 번역 예시 <img>':'Translated sentence';
   }};
  }}});
 });
 const example={...data.items[0],tldr:{ko:'',en:'A sample excerpt.',basis:'description'}};
 await translation.route('**/research.json*',route=>route.fulfill({json:{...data,items:[example]}}));
 await translation.goto(base+'#/research');
 const excerpt=translation.locator('.research-item .research-tldr:has(.original-excerpt)').first();
 const original=await excerpt.locator('.original-excerpt').innerText();
 await excerpt.locator('.translate').click();
 await excerpt.locator('.translation-status').filter({hasText:'자동 번역 · 발췌 번역 예시 <img>'}).waitFor();
 assert.equal(await excerpt.locator('img').count(),0);
 assert.equal(await excerpt.locator('.original-excerpt').innerText(),original);
 await translation.goto(base+'#/network/can-bus');await translation.waitForSelector('.article');
 await translation.locator('[data-language=en]').click();
 const article=translation.locator('.article'),korean=await article.innerHTML();
 const addresses=await article.locator('a').evaluateAll(links=>links.map(link=>link.href));
 await translation.evaluate(()=>{window.failTranslation=true;});
 await translation.locator('.source-notice .translate').click();
 await translation.getByText(/Translation unavailable/).waitFor();
 assert.equal(await article.innerHTML(),korean);
 await translation.evaluate(()=>{window.failTranslation=false;});
 await translation.locator('.source-notice .translate').click();
 await translation.getByText(/Machine translation/).waitFor();
 assert.equal(await article.getAttribute('lang'),'en');
 assert.deepEqual(await article.locator('a').evaluateAll(links=>links.map(link=>link.href)),addresses);
 assert.equal(await translation.locator('.toc [data-section]').first().textContent(),await article.locator('h2').first().textContent());
 assert.ok(await translation.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);
 console.log('PASS: five conferences, Korean summary search, English excerpts and summaries, home TL;DRs and dark/mobile.');
}finally{await browser.close();}

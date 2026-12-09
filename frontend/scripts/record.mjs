// Records genuine browser interactions with the running local app; no API mocking.
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('..'),evidence=path.join(root,'docs/evidence');
const browser=await chromium.launch();
for(const part of (process.env.PART?[process.env.PART]:['4.1','4.2','4.3'])){
 const dir=path.join(evidence,'recordings',part);await fs.mkdir(dir,{recursive:true});
 const ctx=await browser.newContext({viewport:{width:1280,height:900},recordVideo:{dir,size:{width:1280,height:900}}});
 const page=await ctx.newPage(); const start=Date.now(); const responses=[];
 page.on('response',async r=>{if(r.url().includes('/api/')&&!r.url().includes('/api/state')){try{responses.push({url:new URL(r.url()).pathname,status:r.status(),body:await r.json()});}catch{}}});
 async function caption(text){await page.evaluate(text=>{let x=document.querySelector('#recording-caption');if(!x){x=document.createElement('div');x.id='recording-caption';x.style='position:fixed;bottom:15px;left:100px;right:30px;padding:13px 20px;background:#07111ff5;color:#e6f5ee;border:1px solid #86c9b0;border-radius:6px;z-index:9999;font:15px sans-serif;line-height:1.5;box-shadow:0 4px 20px #000';document.body.append(x);}x.textContent=text;},text);}
 async function click(name){await page.getByRole('button',{name,exact:true}).click();}
 await page.goto('http://127.0.0.1:5174');
 if(part==='4.1'){
  await caption('Part 4.1 · Real Yahoo Finance observations → FastAPI → SQLite → browser WebSocket chart. Source age is visible.');
  await page.waitForTimeout(7000);
  await page.screenshot({path:path.join(evidence,'live-dashboard.png'),fullPage:true});
  await click('Inspect SQLite records');await page.getByText(/persisted observations · latest 20/).click();
  await caption('SQLite retains observation identity, source time and receipt time. Exact duplicates do not create extra observations.');await page.waitForTimeout(6000);
  await click('Test feed disconnect');await page.waitForTimeout(2000);
  await caption('Intentional unavailable-feed test: the feed is paused. Recorded data stays visible; the app does not label it fresh.');await page.waitForTimeout(6000);
  await click('Reconnect feed');await page.waitForTimeout(3000);
  await click('Replay stored bars');await caption('Replay reconstructs the first N recorded observations in receipt order. Future revisions are hidden.');await page.waitForTimeout(5000);
  await click('Exit replay');
 }else if(part==='4.2'){
  await page.getByRole('combobox',{name:'Data view'}).selectOption('demo');
  await caption('Part 4.2 · Explicit synthetic fixture: 180 candles with SMA 5 and SMA 20. This is not real market performance.');await page.waitForTimeout(6000);
  await click('Backtest current data');await caption('A signal formed on a completed close fills at the next candle’s open. $1 per fill. Return, drawdown and final equity are calculated.');await page.waitForTimeout(6500);
  await page.getByRole('heading',{name:'Backtest order ledger'}).scrollIntoViewIfNeeded();await caption('The ledger records filled and rejected orders. Known accounting examples and pandas independently verify the calculations.');await page.waitForTimeout(6000);
  await page.getByRole('combobox',{name:'Data view'}).selectOption('live');await click('Historical backtest');
  await caption('Yahoo historical data is evaluated separately. Single-instrument, short-sample results do not establish future returns.');await page.waitForTimeout(7000);
  await page.screenshot({path:path.join(evidence,'historical-backtest.png'),fullPage:true});
 }else{
  await caption('Part 4.3 · Live AI requests use market bars, indicators and the paper account. No model response can bypass execution checks.');
  await page.getByRole('textbox',{name:'Ask the workstation'}).fill('In two sentences, explain the current feed, latest SMA signal and simulated account.');
  await click('Ask copilot ↗');await page.getByRole('button',{name:'Ask copilot ↗',exact:true}).waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('textarea')?.nextElementSibling?.querySelector('button')?.disabled,{timeout:35000});
  await page.waitForTimeout(2500);
  await click('Inspect AI decision');await page.waitForFunction(()=>![...document.querySelectorAll('button')].find(x=>x.textContent==='Inspect AI decision')?.disabled,{timeout:35000});
  await click('Start automatic bot');await page.waitForTimeout(6500);await page.getByText('Last automatic decision',{exact:true}).click();await page.locator('.assistant details pre').evaluate(el=>{el.scrollTop=el.scrollHeight;});await caption('Automatic bot result: inspect the checked decision, skipped action and resulting simulated account.');await page.waitForTimeout(3000);await click('Stop automatic bot');
  await caption('Checked decisions: only buy, sell or hold plus explanation; freshness, crossover agreement, candle revision and idempotency gate every fill.');await page.waitForTimeout(3000);
  await page.getByRole('textbox',{name:'Ask the workstation'}).fill('Describe only the chart image visible here, including the moving averages. Keep it brief.');
  await click('Interpret chart image');await page.waitForFunction(()=>![...document.querySelectorAll('button')].find(x=>x.textContent==='Interpret chart image')?.disabled,{timeout:35000});await page.waitForTimeout(2500);
  await caption('Vision receives the actual rendered chart PNG. Process revision: empty model content was rejected, then provider/model settings were corrected.');await page.waitForTimeout(3000);
  await click('Connect mic');await page.waitForTimeout(1200);
  await caption('Audio limitation: no OpenAI API key is available. The session fails clearly; two-way live audio has NOT been verified.');await page.waitForTimeout(3500);
  await page.screenshot({path:path.join(evidence,'ai-and-audio-status.png'),fullPage:true});
 }
 const elapsed=Date.now()-start;if(elapsed<36000)await page.waitForTimeout(36000-elapsed);
 await ctx.close();const filename=await page.video().path();await fs.copyFile(filename,path.join(root,'..',`part-${part}`,'demo.webm'));
 await fs.writeFile(path.join(evidence,`part-${part}-requests.json`),JSON.stringify(responses,null,2));
 console.log(part,'recorded',Math.round((Date.now()-start)/1000),'seconds');
}
await browser.close();

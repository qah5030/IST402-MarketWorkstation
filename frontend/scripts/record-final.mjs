// Automated, edited app demonstration. Synthetic capture input is explicitly labeled.
// All provider responses and market/account results are real requests, never mocked.
import {chromium} from '@playwright/test';import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs/promises';import path from 'node:path';
const project=path.resolve('..'),workspace=path.resolve('../../../../'),out=path.join(workspace,'outputs/assignment-4/demo-package'),scratch=path.join(workspace,'work/final-demo');
await fs.mkdir(scratch,{recursive:true});await fs.mkdir(out,{recursive:true});
const voice=await fs.readFile(path.join(workspace,'work/demo-voice.b64'),'utf8');
const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
for(const part of (process.env.PART?[process.env.PART]:['4.1','4.2','4.3'])){
 const ctx=await browser.newContext({baseURL:'http://127.0.0.1:5174',viewport:{width:1440,height:1000},recordVideo:{dir:path.join(scratch,part),size:{width:1440,height:1000}}});
 if(part==='4.3')await ctx.addInitScript(({voice})=>{
  const raw=Uint8Array.from(atob(voice),c=>c.charCodeAt(0)),v=new DataView(raw.buffer),samples=[];
  for(let i=0;i<raw.length/2;i++)samples.push(v.getInt16(i*2,true)/32768);
  navigator.mediaDevices.getUserMedia=async()=>({getTracks:()=>[{stop(){window.__demoMicStopped=true;}}]});
  AudioContext.prototype.createMediaStreamSource=()=>({connect(){},disconnect(){}});
  window.AudioWorkletNode=class {
   constructor(context){this.port={onmessage:null};let offset=0;
    this.timer=setInterval(()=>{const count=Math.round(context.sampleRate*.1),chunk=new Float32Array(count);
     for(let i=0;i<count;i++){const index=offset+Math.floor(i*16000/context.sampleRate);chunk[i]=samples[index]||0;}
     offset+=1600;this.port.onmessage?.({data:chunk});},100);
   }
   connect(){}disconnect(){clearInterval(this.timer);}
  };
 },{voice});
 const page=await ctx.newPage(),start=Date.now();const requests=[],scenes=[],audio=[];let firstInput=null,turnComplete=false,audioError=null,nextAudioEnd=0;
 const now=()=>((Date.now()-start)/1000);
 page.on('response',async response=>{const u=new URL(response.url());if(u.pathname.startsWith('/api/')&&!['/api/state','/api/audio/session'].includes(u.pathname)){try{requests.push({path:u.pathname,status:response.status(),body:await response.json()});}catch{}}});
 page.on('websocket',socket=>{if(!socket.url().endsWith('/ws/audio/gemini'))return;
  socket.on('framesent',frame=>{try{const d=JSON.parse(frame.payload.toString());if(d.type==='audio'&&firstInput===null)firstInput=now();}catch{}});
  socket.on('framereceived',frame=>{try{const d=JSON.parse(frame.payload.toString());if(d.type==='audio'){
    const bytes=Buffer.from(d.data,'base64'),rate=d.sample_rate||24000,at=Math.max(now(),nextAudioEnd);nextAudioEnd=at+bytes.length/(rate*2);audio.push({at,rate,bytes});
   }else if(d.type==='turn_complete')turnComplete=true;else if(d.type==='error')audioError=d.message;
  }catch{}});
 });
 async function caption(text){await page.evaluate(text=>{let c=document.querySelector('#demo-caption');if(!c){c=document.createElement('div');c.id='demo-caption';c.style='position:fixed;left:105px;right:25px;bottom:14px;z-index:9999;background:#07111ff2;border:1px solid #8ddac0;border-radius:8px;padding:13px 17px;color:#e4f4ed;font:15px/1.5 sans-serif;box-shadow:0 4px 18px #0008';document.body.append(c);}c.textContent=text;},text);}
 async function click(name){await page.getByRole('button',{name,exact:true}).click();}
 async function scene(name,run){const from=now();await run();scenes.push({name,start:from,end:now()});}
 async function idle(ms){await page.waitForTimeout(ms);}
 async function readyButton(name){await page.getByRole('button',{name,exact:true}).waitFor({state:'visible'});await page.waitForFunction(name=>![...document.querySelectorAll('button')].find(x=>x.textContent===name)?.disabled,name,{timeout:35000});}
 await page.goto('http://127.0.0.1:5174');await readyButton('Ask copilot ↗');
 if(part==='4.1'){
  await scene('live-market',async()=>{await caption('4.1 · Real Yahoo feed → FastAPI → SQLite → browser WebSocket. Source age measures source freshness.');await idle(7000);});
  await scene('persistence',async()=>{await click('Inspect SQLite records');await page.getByText(/persisted observations · latest 20/).click();await caption('Each stored observation has an identity, source time and receipt time. Duplicate/revision behavior is tested.');await idle(7000);});
  await scene('unavailable-feed',async()=>{await click('Test feed disconnect');await page.getByRole('button',{name:'Reconnect feed',exact:true}).waitFor();await page.locator('.toolbar').scrollIntoViewIfNeeded();await caption('Unavailable-feed demonstration: stored data remains visible while the connection is deliberately paused.');await idle(6000);});
  await click('Reconnect feed');await idle(2000);
  await scene('replay',async()=>{await click('Replay stored bars');await page.locator('.toolbar').scrollIntoViewIfNeeded();await caption('Replay exposes a receipt-order prefix of recorded observations; future revisions are hidden. The live account is unchanged.');await idle(6500);await click('Exit replay');});
 }else if(part==='4.2'){
  await scene('indicators',async()=>{await page.getByRole('combobox',{name:'Data view',exact:true}).selectOption('demo');await caption('4.2 · Explicit synthetic fixture. SMA 5 and SMA 20 use completed closes; an open candle cannot trigger a trade.');await idle(6000);});
  await scene('backtest',async()=>{await click('Backtest current data');await caption('Backtest: a close-time crossover fills at the next bar’s open, with a $1 fee per fill. Results include return, drawdown and equity.');await idle(7000);});
  await scene('ledger',async()=>{await page.getByRole('heading',{name:'Backtest order ledger'}).scrollIntoViewIfNeeded();await caption('The ledger records filled and rejected orders. The accounting test turns a known $1,000 example into $1,037 after fees.');await idle(7000);});
  await scene('historical',async()=>{await page.getByRole('combobox',{name:'Data view',exact:true}).selectOption('live');await click('Historical backtest');await readyButton('Ask copilot ↗');await caption('Stored Yahoo history is evaluated separately. One instrument and a short sample cannot establish future performance; no slippage is modeled.');await idle(7000);});
 }else{
  await scene('chat',async()=>{await page.getByRole('textbox',{name:'Ask the workstation'}).fill('In one sentence, explain the current simulated account and latest completed signal.');await caption('4.3 · Grounded chatbot: live market observations, indicators and paper account. Provider waiting is shortened in this edited video.');await click('Ask copilot ↗');await readyButton('Ask copilot ↗');await idle(3500);});
  await scene('automatic-bot',async()=>{let fresh=false;for(let i=0;i<25;i++){const state=await (await page.request.get('/api/state')).json();if(state.feed.status==='receiving'&&!state.feed.stale){fresh=true;break;}await idle(1000);}if(!fresh)throw Error('Fresh market source required for automatic bot recording');const audit=new DatabaseSync(path.join(project,'backend/data/market.sqlite'),{readOnly:true});const began=Date.now()/1000;await click('Start automatic bot');let observed=false;for(let i=0;i<60;i++){const row=audit.prepare("SELECT created FROM events WHERE kind='decision' ORDER BY id DESC LIMIT 1").get();if(row&&row.created>=began){observed=true;break;}await idle(500);}audit.close();await click('Stop automatic bot');if(!observed)throw Error('Automatic bot did not produce a fresh checked decision during this recording');await page.getByText('Last automatic decision',{exact:true}).click();await caption('Automatic bot: schema, completed crossover, freshness, context revision and idempotency checks determine an action or a valid hold.');await idle(2000);await page.locator('.assistant details pre').first().evaluate(el=>{el.scrollTop=el.scrollHeight;});await idle(2000);});
  await scene('vision',async()=>{await page.getByRole('textbox',{name:'Ask the workstation'}).fill('Describe the chart image and its two moving averages in one sentence.');await click('Interpret chart image');await readyButton('Interpret chart image');await caption('Vision receives the actual chart PNG. Its explanation cannot authorize an order.');await idle(3500);});
  await scene('live-audio',async()=>{await page.getByRole('combobox',{name:'Audio provider',exact:true}).selectOption('gemini');await caption('LIVE GEMINI · Synthesized microphone PCM is injected for this automated demo. The spoken response comes from the actual provider.');await click('Connect mic');
   for(let i=0;i<90&&!turnComplete&&!audioError;i++)await idle(500);
   if(audioError)throw Error(audioError);if(!turnComplete||!audio.length)throw Error('No completed live audio response');
   await page.getByText('Live audio transcript',{exact:true}).click();
   await caption('Live speech transcript and spoken response: synthetic question, actual Gemini audio. No physical microphone/speaker success is claimed.');
   if(nextAudioEnd>now())await idle((nextAudioEnd-now())*1000+500);
   await click('Disconnect');await idle(1500);
  });
  await scene('process',async()=>{await caption('Process revision: OpenAI returned an exhausted-credit error. Gemini Live was added. Independent PCM, relay and browser checks verify the paths; trading stays simulated.');await idle(4500);});
 }
 if(part!=='4.3'&&now()<37)await idle((37-now())*1000);
 await page.screenshot({path:path.join(out,`part-${part}-preview.png`),fullPage:true});
 const rawDuration=now();await ctx.close();const rawPath=await page.video().path();await fs.copyFile(rawPath,path.join(scratch,`part-${part}-raw.webm`));
 const meta={part,rawDuration,scenes,firstInput,firstAudioAt:audio[0]?.at,lastAudioEnd:nextAudioEnd,providerAudioBytes:audio.reduce((n,x)=>n+x.bytes.length,0),turnComplete,requests};
 if(audio.length){
  const rate=24000,length=Math.ceil(Math.max(nextAudioEnd,rawDuration)*rate)*2,pcm=Buffer.alloc(length);
  for(const chunk of audio){if(chunk.rate!==rate)throw Error('Unexpected provider PCM rate');chunk.bytes.copy(pcm,Math.round(chunk.at*rate)*2);}
  await fs.writeFile(path.join(scratch,'gemini-response.pcm'),pcm);
 }
 await fs.writeFile(path.join(scratch,`part-${part}-meta.json`),JSON.stringify(meta,null,2));console.log(part,'recorded',rawDuration.toFixed(1),'seconds; live audio bytes',meta.providerAudioBytes);
}
await browser.close();

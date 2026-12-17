import {test,expect} from '@playwright/test';
test('fixture backtest shows signals, performance and fills',async({page})=>{
 await page.goto('/'); await page.getByRole('combobox',{name:'Data view'}).selectOption('demo');
 await expect(page.getByRole('heading',{name:'DEMO 1m',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Backtest current data',exact:true}).click();
 await expect(page.getByText('$10,028.79',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Backtest order ledger'})).toBeVisible();
 await page.getByRole('button',{name:'Replay stored bars',exact:true}).click();
 await expect(page.getByText(/Replaying prefix/)).toBeVisible();
 await page.getByRole('button',{name:'Exit replay',exact:true}).click();
 await expect(page.getByText(/180 candles/)).toBeVisible();
});
test('feed interruption and recovery is visible',async({page})=>{
 await page.request.post('/api/feed/resume');
 try{
  await page.goto('/');await page.getByRole('button',{name:'Test feed disconnect',exact:true}).click();
  await expect(page.getByText('unavailable (test disconnect)',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Reconnect feed',exact:true}).click();
  await expect(page.getByRole('button',{name:'Test feed disconnect',exact:true})).toBeVisible();
 }finally{await page.request.post('/api/feed/resume');}
});
test('missing audio provider fails without claiming a live session (mocked)',async({page})=>{
 await page.route('**/api/audio/session',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({detail:'OpenAI key required for live audio'})}));
 await page.goto('/'); await page.getByRole('combobox',{name:'Audio provider'}).selectOption('openai');await page.getByRole('button',{name:'Connect mic',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('OpenAI key required');
 await expect(page.getByText('◉ Live audio · Disconnected',{exact:true})).toBeVisible();
});

test('audio quota error is visible beside the controls and releases resources (mocked)',async({page})=>{
 await page.addInitScript(()=>{
  navigator.mediaDevices.getUserMedia=async()=>({getTracks:()=>[{stop(){window.__audioStopped=true;}}]});
  window.RTCPeerConnection=class {
   addTrack(){} createDataChannel(){return {close(){}};}
   async createOffer(){return {type:'offer',sdp:'test-offer'};}
   async setLocalDescription(d){this.localDescription=d;}
   close(){window.__peerClosed=true;}
  };
 });
 await page.route('**/api/audio/session',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({value:'test-token'})}));
 await page.route('https://api.openai.com/v1/realtime/calls',route=>route.fulfill({status:429,contentType:'application/json',body:JSON.stringify({error:{code:'credit_balance_exhausted',type:'insufficient_quota'}})}));
 await page.goto('/');await page.getByRole('combobox',{name:'Audio provider'}).selectOption('openai');await page.getByRole('button',{name:'Connect mic',exact:true}).click();
 await expect(page.locator('.audio-error')).toContainText('no API credits available');
 await expect(page.getByRole('link',{name:'Open API billing ↗',exact:true})).toBeVisible();
 await expect(page.locator('.audio-row')).toContainText('Disconnected');
 expect(await page.evaluate(()=>window.__audioStopped&&window.__peerClosed)).toBe(true);
});

test('Gemini is default and missing key does not fall back to paid OpenAI (mocked)',async({page})=>{
 let openaiCalls=0;
 await page.route('**/api/audio/config',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({gemini_configured:false,openai_configured:true})}));
 await page.route('**/api/audio/session',route=>{openaiCalls++;return route.abort();});
 await page.goto('/');await expect(page.getByRole('combobox',{name:'Audio provider'})).toHaveValue('gemini');
 await page.getByRole('button',{name:'Connect mic',exact:true}).click();
 await expect(page.locator('.audio-error')).toContainText('GEMINI_API_KEY');
 await expect(page.getByRole('link',{name:'Get Gemini API key ↗',exact:true})).toBeVisible();
 expect(openaiCalls).toBe(0);
});

test('Gemini routes mocked capture PCM, receives audio/transcript and disconnects (mocked)',async({page})=>{
 let chunks=0;
 await page.addInitScript(()=>{
  // CI has no reliable hardware render clock. Inject capture chunks here;
  // the actual processor is verified independently with known input samples.
  window.AudioWorkletNode=class {
   constructor(){this.port={onmessage:null};this.timer=setInterval(()=>this.port.onmessage?.({data:new Float32Array(2048).fill(.1)}),50);}
   connect(){} disconnect(){clearInterval(this.timer);}
  };
  navigator.mediaDevices.getUserMedia=async()=>{const track={readyState:'live',stop(){this.readyState='ended';}};window.__testMicStream={getTracks:()=>[track]};return window.__testMicStream;};
  AudioContext.prototype.createMediaStreamSource=()=>({connect(){},disconnect(){}});
 });
 await page.route('**/api/audio/config',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({gemini_configured:true})}));
 await page.routeWebSocket('**/ws/audio/gemini',ws=>{
  ws.send(JSON.stringify({type:'ready',provider:'gemini'}));
  ws.onMessage(raw=>{const input=JSON.parse(raw);if(input.type==='audio'){
   chunks++;if(chunks===1){
    ws.send(JSON.stringify({type:'audio',data:Buffer.alloc(1024).toString('base64'),sample_rate:24000}));
    ws.send(JSON.stringify({type:'transcript',role:'assistant',text:'Mocked account explanation'}));
   }
  }});
 });
 await page.goto('/');await page.getByRole('button',{name:'Connect mic',exact:true}).click();
 await expect(page.locator('.audio-row')).toContainText('Connected · Gemini');
 await expect(page.getByText('Live audio transcript',{exact:true})).toBeVisible();
 await page.getByText('Live audio transcript',{exact:true}).click();
 await expect(page.locator('.assistant details').filter({hasText:'Live audio transcript'}).locator('pre')).toContainText('Mocked account explanation');
 expect(chunks).toBeGreaterThan(0);
 await page.getByRole('button',{name:'Disconnect',exact:true}).click();
 await expect(page.locator('.audio-row')).toContainText('Disconnected');
 expect(await page.evaluate(()=>window.__testMicStream.getTracks().every(t=>t.readyState==='ended'))).toBe(true);
});

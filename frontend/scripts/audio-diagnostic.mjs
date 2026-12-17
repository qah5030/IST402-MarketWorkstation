// Local application diagnostic with a synthetic microphone; no personal audio.
import {chromium} from '@playwright/test';
const browser=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const context=await browser.newContext({permissions:['microphone']});
const page=await context.newPage();
page.on('response',async r=>{if(r.url().includes('/realtime/calls')){let body;try{body=await r.json();}catch{}const e=body?.error;console.log(JSON.stringify({sdp_status:r.status(),code:e?.code,type:e?.type,message:typeof e?.message==='string'?e.message.replace(/(?:sk-|ek_)[A-Za-z0-9_-]+/g,'[redacted]'):undefined}));}});
page.on('pageerror',e=>console.log('Page error:',e.message));
await page.goto('http://127.0.0.1:5174/');
await page.getByRole('button',{name:'Connect mic',exact:true}).click();
for(let i=0;i<12;i++){
 await page.waitForTimeout(1000);
 const status=await page.locator('.audio-row span').innerText();
 const errors=await page.getByRole('alert').allTextContents();
 console.log(JSON.stringify({second:i+1,status,errors}));
 if(errors.length)break;
}
await page.getByRole('button',{name:'Disconnect',exact:true}).click();
await browser.close();

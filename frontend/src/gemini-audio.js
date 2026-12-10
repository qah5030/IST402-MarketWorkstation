// Real PCM audio transport. No API keys or trading actions are accepted here.
export function pcm16(samples,inputRate,targetRate=16000){
 const ratio=inputRate/targetRate;
 const output=new ArrayBuffer(Math.floor(samples.length/ratio)*2),view=new DataView(output);
 for(let i=0;i<output.byteLength/2;i++){
  let total=0,count=0;
  for(let n=Math.floor(i*ratio);n<Math.min(samples.length,Math.floor((i+1)*ratio));n++){total+=samples[n];count++;}
  const sample=Math.max(-1,Math.min(1,count?total/count:0));
  view.setInt16(i*2,Math.round(sample*(sample<0?32768:32767)),true);
 }
 return new Uint8Array(output);
}
function base64(bytes){let s='';for(const byte of bytes)s+=String.fromCharCode(byte);return btoa(s);}
export class GeminiAudio {
 constructor({status,error,transcript}){this.status=status;this.error=error;this.transcript=transcript;this.sources=new Set();this.nextPlay=0;this.stopped=false;}
 async start(){
  try{
   // Unlock output within the user's click before asynchronous connection work.
   this.ctx=new AudioContext();await this.ctx.resume();this.check();
   const r=await fetch('/api/audio/config');const config=await r.json();this.check();
   if(!r.ok||!config.gemini_configured)throw Error('Gemini key is not configured. Add GEMINI_API_KEY to backend/.env and restart the backend.');
   this.status('Connecting to Gemini');
   this.ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/ws/audio/gemini`);
   await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{reject(Error('Gemini audio connection timed out.'));},25000);
    this.rejectConnect=message=>{clearTimeout(timer);reject(Error(message));};
    this.ws.onmessage=event=>{
     try{
      const data=JSON.parse(event.data);
      if(data.type==='ready'){clearTimeout(timer);this.rejectConnect=null;resolve();}
      else if(data.type==='error')this.fail(data.message||'Gemini audio failed.');
      else if(data.type==='audio')this.play(data);
      else if(data.type==='interrupted')this.clearPlayback();
      else if(data.type==='transcript')this.transcript(data);
     }catch{this.fail('Invalid audio response from Gemini.');}
    };
    this.ws.onerror=()=>this.fail('Gemini audio connection failed. Check the backend and network.');
    this.ws.onclose=()=>{if(!this.stopped)this.fail('Gemini audio connection closed. Reconnect to try again.');};
   });
   this.check();this.status('Allow microphone access');
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   if(this.stopped){stream.getTracks().forEach(t=>t.stop());return;}
   this.mic=stream;
   await this.ctx.audioWorklet.addModule('/pcm-capture-worklet.js');this.check();
   this.input=this.ctx.createMediaStreamSource(stream);
   this.capture=new AudioWorkletNode(this.ctx,'pcm-capture');
   this.capture.onprocessorerror=()=>this.fail('Microphone processing failed. Refresh the page and reconnect.');
   // The capture worklet emits silence, so the microphone is not played back locally.
   this.capture.port.onmessage=event=>{
    if(this.stopped||this.ws.readyState!==WebSocket.OPEN)return;
    if(this.ws.bufferedAmount>262144){this.fail('Audio upload cannot keep up. Check your connection and reconnect.');return;}
    this.ws.send(JSON.stringify({type:'audio',data:base64(pcm16(event.data,this.ctx.sampleRate))}));
   };
   this.input.connect(this.capture);this.capture.connect(this.ctx.destination);
   this.status('Connected · Gemini');
  }catch(e){if(!this.stopped)this.fail(e.message);}
 }
 check(){if(this.stopped)throw Error('Audio connection cancelled.');}
 play({data,sample_rate=24000}){
  if(this.stopped)return;
  const raw=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  if(raw.length%2||sample_rate<8000||sample_rate>48000)throw Error('Invalid PCM response');
  const view=new DataView(raw.buffer),buffer=this.ctx.createBuffer(1,raw.length/2,sample_rate),channel=buffer.getChannelData(0);
  for(let i=0;i<channel.length;i++)channel[i]=view.getInt16(i*2,true)/32768;
  const source=this.ctx.createBufferSource();source.buffer=buffer;source.connect(this.ctx.destination);
  source.onended=()=>this.sources.delete(source);this.sources.add(source);
  const when=Math.max(this.ctx.currentTime+.02,this.nextPlay);source.start(when);this.nextPlay=when+buffer.duration;
 }
 clearPlayback(){for(const source of this.sources){try{source.stop();}catch{}}this.sources.clear();this.nextPlay=0;}
 fail(message){if(this.stopped)return;this.error(message);this.stop();}
 stop(){
  if(this.stopped)return;this.stopped=true;
  this.rejectConnect?.('Audio connection cancelled.');this.rejectConnect=null;
  if(this.ws){this.ws.onclose=this.ws.onerror=null;if(this.ws.readyState===WebSocket.OPEN)this.ws.send(JSON.stringify({type:'end'}));this.ws.close();}
  this.capture?.disconnect();this.input?.disconnect();this.silence?.disconnect();
  this.mic?.getTracks().forEach(t=>t.stop());this.clearPlayback();
  if(this.ctx&&this.ctx.state!=='closed')this.ctx.close().catch(()=>{});
  this.status('Disconnected');
 }
}

import test from 'node:test';import assert from 'node:assert/strict';import {pcm16} from '../src/gemini-audio.js';
test('PCM16 is little endian and clips microphone peaks',()=>{assert.deepEqual([...pcm16(new Float32Array([-2,-1,0,1,2]),16000)],[0,128,0,128,0,0,255,127,255,127]);});
test('48k microphone audio becomes 16k PCM with averaged samples',()=>{const result=pcm16(new Float32Array([1,1,1,-1,-1,-1]),48000);const v=new DataView(result.buffer);assert.equal(result.byteLength,4);assert.equal(v.getInt16(0,true),32767);assert.equal(v.getInt16(2,true),-32768);});
import vm from 'node:vm';import fs from 'node:fs';
test('capture processor batches exact samples across render blocks',()=>{
 let Processor;const frames=[];
 const sandbox={AudioWorkletProcessor:class{constructor(){this.port={postMessage:data=>frames.push(Array.from(data))};}},Float32Array,registerProcessor:(name,cls)=>{assert.equal(name,'pcm-capture');Processor=cls;}};
 vm.runInNewContext(fs.readFileSync(new URL('../public/pcm-capture-worklet.js',import.meta.url),'utf8'),sandbox);
 const processor=new Processor();
 for(let i=0;i<16;i++)assert.equal(processor.process([[new Float32Array(128).fill(i/16)]]),true);
 assert.equal(frames.length,1);assert.equal(frames[0].length,2048);assert.equal(frames[0][0],0);assert.equal(frames[0][2047],15/16);
 assert.equal(processor.process([]),true);assert.equal(frames.length,1);
});

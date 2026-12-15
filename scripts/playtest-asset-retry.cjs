// A transient CDN image failure must recover, share one job, and retain its working URL.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');let calls=0;
class Image {async decode(){calls++;if(calls===1)throw Error('Temporary image failure')}}
const FF={},context={window:{FF},Image,Map,Promise,Error,decodeURI,setTimeout:fn=>fn()};
vm.runInNewContext(fs.readFileSync('js/assets.js','utf8'),context);
(async()=>{const a=FF.assets.image('board.webp'),b=FF.assets.image('board.webp');assert.equal(a,b);const image=await a;assert.equal(calls,2);assert.equal(image.src,'board.webp?ff-retry=1');assert.equal(await FF.assets.image('board.webp'),image);assert.equal(calls,2);console.log('Transient image failure recovered automatically; shared decoded image and successful retry URL retained.');})().catch(e=>{console.error(e);process.exit(1)});

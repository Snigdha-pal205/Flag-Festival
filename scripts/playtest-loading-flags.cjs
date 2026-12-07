// Loading artwork regression: three real country flags, changed on each title entry.
const fs=require('fs'),assert=require('assert/strict');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const tabs=await(await fetch(`http://127.0.0.1:${process.env.FF_CDP_PORT||9805}/json/list`)).json(),ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let seq=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m.result);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')console.log('ERROR',m.params.exceptionDetails.exception?.description)};const call=(method,params={})=>new Promise(r=>{pending.set(++seq,r);ws.send(JSON.stringify({id:seq,method,params}))});const run=async expression=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value};const until=async e=>{for(let i=0;i<800;i++){try{if(await run(e))return}catch{}await sleep(50)}throw Error('Timeout '+e)};const shot=async name=>{const r=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('/private/tmp/'+name+'.png',Buffer.from(r.data,'base64'))};

await call('Runtime.enable');await call('Page.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:'http://127.0.0.1:8080/?debug=1'});await until('window.FF?.debug?.panel&&FF.world?.catalog');await run('FF.debug.open(false);void 0');
let previous=[],previousPixels=null;
for(let i=0;i<5;i++){
 if(i)await run('FF.app.go(new FF.scenes.Title(),false);void 0');
 await until('FF.current instanceof FF.scenes.Title && FF.current.loadingCountries?.length===3');
 const ids=await run('FF.current.loadingCountries');assert.equal(new Set(ids).size,3);assert.ok(ids.every(id=>!previous.includes(id)));previous=ids;
 const pixels=await run(`(()=>{const canvas=FF.current.w.scene.background.image,ctx=canvas.getContext('2d');return [[50,400,480,210],[190,620,240,210]].map(box=>{const a=ctx.getImageData(...box).data;let hash=2166136261;for(let j=0;j<a.length;j+=4)hash=Math.imul(hash^a[j]^a[j+1]<<8^a[j+2]<<16,16777619);return hash>>>0;});})()`);
 if(previousPixels)pixels.forEach((hash,j)=>assert.notEqual(hash,previousPixels[j],'Both left puzzle displays must change their rendered artwork'));
 previousPixels=pixels;
 console.log('Loading flags',i+1,ids);await shot('world-loading-random-'+i);
}
await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});await run('FF.app.go(new FF.scenes.Title(),false);void 0');await until('FF.current.loadingCountries?.length===3');await sleep(500);await shot('world-loading-random-portrait');console.log('Five loading screens: three distinct countries each, no immediate repeats; portrait preview passed.');ws.close();})();

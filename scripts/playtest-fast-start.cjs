const assert=require('node:assert/strict'),fs=require('node:fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const base='http://127.0.0.1:9805',target=await(await fetch(base+'/json/new?about:blank',{method:'PUT'})).json(),ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.description||a.value).join(' '))};
 const call=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,m=>m.error?reject(Error(m.error.message)):resolve(m.result));ws.send(JSON.stringify({id,method,params}))});
 const run=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value};
 const until=async expression=>{for(let n=0;n<1200;n++){if(await run(expression))return;await sleep(50)}throw Error('Timeout '+expression)};

 const requests=new Map(),late=[],httpFailures=[];let phase='loading',bytes=0;
 const original=ws.onmessage;ws.onmessage=e=>{original(e);const m=JSON.parse(e.data),p=m.params;
  if(m.method==='Network.requestWillBeSent'){requests.set(p.requestId,{url:p.request.url,type:p.type,phase});if(phase==='map'&&p.type==='Image'&&/^https?:/.test(p.request.url))late.push(p.request.url)}
  if(m.method==='Network.loadingFinished')bytes+=p.encodedDataLength;
  if(m.method==='Network.responseReceived'&&p.response.status>=400)httpFailures.push({url:p.response.url,status:p.response.status});
 };
 await call('Page.enable');await call('Page.bringToFront');await call('Runtime.enable');await call('Network.enable');await call('Network.clearBrowserCache');await call('Network.setCacheDisabled',{cacheDisabled:false});
 await call('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:4*1024*1024,uploadThroughput:1024*1024,connectionType:'wifi'});
 await call('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:3,mobile:true});
 const url=process.env.FF_GAME_URL||'http://127.0.0.1:8081/',start=Date.now();await call('Page.navigate',{url:url});
 await until('document.getElementById("boot-loader")?.dataset.ready==="true"');
 const loaderMs=Math.round(await run("performance.getEntriesByName('ff-loader-art-ready')[0].startTime"));
 const bootShot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('/private/tmp/ff-loader-first.png',Buffer.from(bootShot.data,'base64'));
 await until('window.FF?.story?.Opening&&FF.current instanceof FF.story.Opening');
 const coldMs=Date.now()-start,coldBytes=bytes;phase='opening';
 assert(await run(`performance.getEntriesByType('resource').filter(r=>r.initiatorType==='script').every(r=>r.startTime>=performance.getEntriesByName('ff-loader-art-ready')[0].startTime)`),'Game scripts must wait for the complete decoded loader');
 assert(![...requests.values()].some(r=>/mesh-model[^/]*\.json/.test(r.url)),'Original 34MB JSON must not download');
 assert(await run('FF.entrance.progress===1&&FF.Explorer.progress===1'));
 for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x:640,y:330,button:'left',clickCount:1});
 await until('FF.current.waitingForYes');
 await run('Promise.all([FF.assets.gameplay(),FF.app.nextRound])');
 assert(await run('Object.values(FF.pngArt.images).every(im=>im.complete&&im.naturalWidth>0)'));
 phase='map';await run(`FF.current.startGroup.querySelector('[role=button]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));void 0`);
 await until('FF.current instanceof FF.games.map3&&FF.current.ready');await sleep(800);
 assert.deepEqual(late,[],'Map must not fetch visible images after leaving opening');assert.deepEqual(errors,[]);
 const paths=[...requests.values()].filter(r=>r.url.startsWith(url)).map(r=>new URL(r.url).pathname);
 if(url.includes('8081'))assert(paths.filter(p=>p.startsWith('/assets/')).every(p=>/^\/assets\/[a-z0-9.-]+$/.test(p)));
 console.log(JSON.stringify({url,loaderMs,coldMs,coldBytes,requests:requests.size,lateMapImages:late,recoveredHttpFailures:httpFailures,errors}));
 await call('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});ws.close();await fetch(base+'/json/close/'+target.id);
})().catch(e=>{console.error(e);process.exit(1)});

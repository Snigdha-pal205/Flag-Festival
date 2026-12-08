const assert=require('node:assert/strict'),fs=require('node:fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const base='http://127.0.0.1:9805',target=await(await fetch(base+'/json/new?about:blank',{method:'PUT'})).json(),ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.description||a.value).join(' '))};
 const call=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,m=>m.error?reject(Error(m.error.message)):resolve(m.result));ws.send(JSON.stringify({id,method,params}))});
 const run=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value};
 const until=async expression=>{for(let n=0;n<1200;n++){if(await run(expression))return;await sleep(50)}throw Error('Timeout '+expression)};
 await call('Page.enable');await call('Page.addScriptToEvaluateOnNewDocument',{source:`window.auditAudio=[];const NativeAudio=window.Audio;window.Audio=function(...args){const a=new NativeAudio(...args);window.auditAudio.push(a);return a};`});await call('Runtime.enable');await call('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:3,mobile:true});
 await call('Page.navigate',{url:(process.env.FF_GAME_URL||'http://127.0.0.1:8080/')+'?debug=1'});await until('window.FF?.debug?.panel&&FF.assets.progress===1');await run('FF.app.nextRound');
 for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x:810,y:370,button:'left',clickCount:1});
 await run("FF.audio.init();FF.audio.setMusicOn(true);FF.audio.music('festival')");await sleep(1200);
 const playing=await run('({count:window.auditAudio.length,paused:window.auditAudio[0].paused,time:window.auditAudio[0].currentTime,ready:window.auditAudio[0].readyState})');assert.equal(playing.count,1);assert.equal(playing.paused,false);assert(playing.time>.5);await run("FF.audio.music('calm')");assert((await run('window.auditAudio[0].currentTime'))>=playing.time);assert.equal(await run('window.auditAudio.length'),1);assert.deepEqual(errors,[]);console.log(JSON.stringify({music:playing,errors}));ws.close();await fetch(base+'/json/close/'+target.id);
})().catch(e=>{console.error(e);process.exit(1)});

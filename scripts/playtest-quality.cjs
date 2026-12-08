// Retina rendering audit for source or flat S3 builds. Uses its own isolated browser tab.
const fs=require('node:fs'),assert=require('node:assert/strict');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const endpoint=process.env.FF_CDP_URL||'http://127.0.0.1:9805';
 const target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();
 const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let seq=0;const pending=new Map(),errors=[],failed=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||'Runtime exception');
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.description||a.value).join(' '));
  if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failed.push(m.params.response.url);
 };
 const call=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++seq,m=>m.error?reject(Error(m.error.message)):resolve(m.result));ws.send(JSON.stringify({id:seq,method,params}))});
 const run=async expression=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value};
 const until=async expression=>{for(let i=0;i<1200;i++){if(await run(expression))return;await sleep(50)}throw Error('Timeout: '+expression)};
 const out=process.env.FF_TEST_OUTPUT||'/private/tmp/flag-quality';fs.mkdirSync(out,{recursive:true});
 await call('Runtime.enable');await call('Page.enable');await call('Network.enable');
 await call('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:2,mobile:false});
 await call('Page.navigate',{url:(process.env.FF_GAME_URL||'http://127.0.0.1:8080/')+'?debug=1'});
 await until('window.FF?.debug?.panel&&FF.assets.progress===1');await run('FF.app.nextRound');
 for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x:1217,y:697,button:'left',clickCount:1});
 assert.equal(await run('FF.audio.voiceEnabled'),false);
 const results=[];
 for(const scene of ['map3','sort','paint','build','jigsaw','catch','reveal','finish']){
  await run(`FF.debug.launch({region:'asia',scene:'${scene}',countryIds:['armenia','azerbaijan','georgia'],level:'easy',skip:true})`);
  await until('!FF.three.warming');await sleep(750);
  const state=await run(`(()=>{const r=FF.three.r,s=FF.current,fd=s.fd;return {scene:'${scene}',dpr:r.getPixelRatio(),canvas:[r.domElement.width,r.domElement.height],shadows:r.shadowMap.enabled,fullTexture:fd?FF.three.flags.tex(s.flagId).image.width:null,voice:FF.pip.char.talking,drawCalls:r.info.render.calls,triangles:r.info.render.triangles}})()`);
  assert.equal(state.dpr,2,'Native retina resolution must remain intact');assert.deepEqual(state.canvas,[2560,1440]);assert.equal(state.shadows,true);assert.equal(state.voice,false);
  if(['paint','build','jigsaw','catch'].includes(scene))assert.equal(state.fullTexture,1536);
  const screenshot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+scene+'.png',Buffer.from(screenshot.data,'base64'));
  results.push(state);
 }
 // Measure real presentation intervals without forcing the engine to draw fake slow frames.
 await run(`FF.debug.launch({region:'asia',scene:'jigsaw',countryIds:['armenia','azerbaijan','georgia'],level:'easy',skip:true})`);await until('!FF.three.warming');await sleep(500);
 const pacing=await run(`new Promise(resolve=>{const times=[];let previous=0;const start=performance.now();function sample(now){if(previous)times.push(now-previous);previous=now;if(now-start<3500)requestAnimationFrame(sample);else{times.sort((a,b)=>a-b);resolve({samples:times.length,medianMs:times[Math.floor(times.length*.5)],p95Ms:times[Math.floor(times.length*.95)],over50ms:times.filter(t=>t>50).length,dpr:FF.three.r.getPixelRatio()})}}requestAnimationFrame(sample)})`);
 assert.equal(pacing.dpr,2);assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 await call('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:3,mobile:true});
 await run(`FF.debug.launch({region:'europe',scene:'paint',countryIds:['albania','andorra','austria'],level:'easy',skip:true})`);
 await until('!FF.three.warming');await sleep(600);
 await run(`(()=>{const s=FF.current;s.glowArea=s.nextArea();s.auditRepaints=0;const original=s.repaint;s.repaint=function(){this.auditRepaints++;return original.call(this)}})()`);
 await sleep(650);
 const mobile=await run(`({dpr:FF.three.r.getPixelRatio(),canvas:[FF.three.r.domElement.width,FF.three.r.domElement.height],hintRepaints:FF.current.auditRepaints,hintVisible:!!FF.current._hintMesh})`);
 assert.equal(mobile.dpr,3);assert.deepEqual(mobile.canvas,[2532,1170]);assert.equal(mobile.hintRepaints,0);assert.equal(mobile.hintVisible,true);
 // Tap the broad region at its hint target, outside the pre-coloured emblem.
 const point=await run(`(()=>{const s=FF.current,a=s.areas.find(a=>a.colour==='red');s.selectPot(s.pots.find(p=>p.colour==='red'));const q=s.areaStage(a),p=new DOMPoint(q.x,q.y).matrixTransform(FF.svg.getScreenCTM());return {x:p.x,y:p.y}})()`);
 for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x:point.x,y:point.y,button:'left',clickCount:1});
 await sleep(650);assert.equal(await run(`FF.current.areas.find(a=>a.colour==='red').filled`),true,'Phone tap must paint the broad red region while the emblem stays finished');
 const phoneShot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/phone-paint.png',Buffer.from(phoneShot.data,'base64'));
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 const report={url:process.env.FF_GAME_URL||'source',results,pacing,mobile,errors,failed};fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 ws.close();await fetch(endpoint+'/json/close/'+target.id);
})().catch(e=>{console.error(e);process.exit(1)});

// Chrome mobile-sized rendering under CPU throttling; not a substitute for physical-phone testing.
const fs=require('node:fs'),assert=require('node:assert/strict');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const base='http://127.0.0.1:9805',target=await(await fetch(base+'/json/new?about:blank',{method:'PUT'})).json(),ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.description||a.value).join(' '))};
 const call=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,m=>m.error?reject(Error(m.error.message)):resolve(m.result));ws.send(JSON.stringify({id,method,params}))});
 const run=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value};
 const until=async expression=>{for(let n=0;n<1200;n++){if(await run(expression))return;await sleep(50)}throw Error('Timeout '+expression)};
 await call('Page.enable');await call('Runtime.enable');await call('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:3,mobile:true});await call('Emulation.setTouchEmulationEnabled',{enabled:true});
 await call('Page.navigate',{url:(process.env.FF_GAME_URL||'http://127.0.0.1:8080/')+'?debug=1'});await until('window.FF?.debug?.panel&&FF.assets.progress===1');await run('FF.app.nextRound');
 for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x:810,y:370,button:'left',clickCount:1});
 const rate=Number(process.env.FF_CPU_RATE||4);await call('Emulation.setCPUThrottlingRate',{rate});
 const scenes=[];
 for(const scene of ['map3','sort','paint','build','jigsaw','catch']){
  await run(`FF.debug.launch({region:'asia',scene:'${scene}',countryIds:['india','nepal','bhutan'],level:'easy',skip:true})`);await sleep(800);
  const sample=await run(`new Promise(resolve=>{const a=[];let p=0;const start=performance.now();function tick(t){if(p)a.push(t-p);p=t;if(t-start<2200)requestAnimationFrame(tick);else{a.sort((x,y)=>x-y);resolve({scene:'${scene}',median:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],over50:a.filter(x=>x>50).length,samples:a.length,dpr:FF.three.r.getPixelRatio()})}}requestAnimationFrame(tick)})`);
  assert.equal(sample.dpr,3);scenes.push(sample);
 }
 const drag=await run(`(()=>{const node=FF.el('g',{},FF.layers.top),moves=[];let end;const off=FF.drag.make(node,{move:p=>moves.push(p),end:p=>end=p});node.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:77,clientX:100,clientY:100}));for(let i=0;i<100;i++)window.dispatchEvent(new PointerEvent('pointermove',{pointerId:77,clientX:150+i,clientY:110}));const up=new PointerEvent('pointerup',{pointerId:77,clientX:300,clientY:120});window.dispatchEvent(up);off();node.remove();return {moves:moves.length,end,expected:FF.toLocal(up)}})()`);
 assert.equal(drag.moves,1);assert.deepEqual(drag.end,drag.expected);
 const cache=await run(`(()=>{const p=FF.pngArt,a=p.texture('sort-tray',512,256),b=p.texture('sort-tray',512,256);return {shared:a===b,width:a.image.width,height:a.image.height,stats:p.cacheStats}})()`);
 assert.equal(cache.shared,true);assert.equal(cache.width,512);
 const lifetime=await run(`(()=>{const s=FF.current;s.running=false;s.flags.forEach(f=>f.state='gone');s.update(0);const before=s.w.updaters.size;const sfx=FF.audio.sfx;FF.audio.sfx=()=>{};let disposed=0;try{for(let i=0;i<30;i++){s.spawn('right');const f=s.flags.at(-1);f.f.cloth.geometry.addEventListener('dispose',()=>disposed++);f.state='gone';s.update(0)}}finally{FF.audio.sfx=sfx}return {before,after:s.w.updaters.size,disposed}})()`);
 assert.equal(lifetime.before,lifetime.after);assert.equal(lifetime.disposed,30);
 assert.deepEqual(errors,[]);await call('Emulation.setCPUThrottlingRate',{rate:1});
 const report={cpuRate:rate,viewport:'844x390 @3x',scenes,drag,cache,lifetime,errors};fs.writeFileSync('/private/tmp/flag-mobile-performance.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));ws.close();await fetch(base+'/json/close/'+target.id);
})().catch(e=>{console.error(e);process.exit(1)});

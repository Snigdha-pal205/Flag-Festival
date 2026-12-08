const assert=require('node:assert/strict'),fs=require('node:fs');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const base='http://127.0.0.1:9805',target=await(await fetch(base+'/json/new?about:blank',{method:'PUT'})).json(),ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.description||a.value).join(' '))};
 const call=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,m=>m.error?reject(Error(m.error.message)):resolve(m.result));ws.send(JSON.stringify({id,method,params}))});
 const run=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value};
 const until=async expression=>{for(let n=0;n<1200;n++){if(await run(expression))return;await sleep(50)}throw Error('Timeout '+expression)};
 await call('Page.enable');await call('Runtime.enable');await call('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:3,mobile:true});
 await call('Page.navigate',{url:(process.env.FF_GAME_URL||'http://127.0.0.1:8080/')+'?debug=1'});await until('window.FF?.debug?.panel&&FF.assets.progress===1');await run('FF.app.nextRound');
 for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x:810,y:370,button:'left',clickCount:1});
 const summary=await run(`(async()=>{const result=[];for(const id of ['india','albania','canada','afghanistan','bhutan','spain','armenia','brazil']){await FF.flags.preloadPictures([id]);const p=FF.paintPlan.prepare(id),areas=FF.flags.areas(id).map(a=>({...a,parts:a.parts.filter(x=>!p.fixed.has(x))})).filter(a=>a.parts.length);result.push({id,fixed:[...p.fixed].map(x=>x.id),partial:p.overlays.filter(x=>x.art).length,remaining:areas.map(a=>a.colour)})}return result})()`);
 const by=id=>summary.find(x=>x.id===id);
 assert.deepEqual(by('india').remaining.sort(),['green','orange','white']);assert(by('india').fixed.length);
 assert.deepEqual(by('albania').remaining,['red']);assert(by('canada').partial>0);assert(by('brazil').remaining.includes('yellow'),'Broad diamond must remain paintable');
 assert.deepEqual(by('armenia').remaining.sort(),['blue','orange','red']);assert(by('bhutan').fixed.length);
 for(const country of ['albania','india']){
  await run(`(()=>{const c=FF.world.byId['${country}'],ids=[c.id,...FF.world.countrySets[c.region].filter(x=>x.id!==c.id).slice(0,2).map(x=>x.id)];return FF.debug.launch({region:c.region,scene:'paint',countryIds:ids,level:'easy',skip:true})})()`);await sleep(650);
  const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('/private/tmp/precoloured-'+country+'.png',Buffer.from(shot.data,'base64'));
  const anchors=await run('(()=>{const s=FF.current;return s.areas.map(a=>{const p=s.paintPlan.anchor(a.parts[0],s.hitCtx);return {colour:a.colour,valid:s.areaAt(p.x,p.y)===a}})})()');assert(anchors.every(a=>a.valid),JSON.stringify(anchors));
  const colours=await run('FF.current.areas.map(a=>a.colour)');
  for(const colour of colours){
   const r=await run(`(()=>{const s=FF.current,a=s.areas.find(a=>a.colour==='${colour}');s.auditRepaints=0;const original=s.repaint;s.repaint=function(){this.auditRepaints++;return original.call(this)};const p=FF.flags.shapeBox(a.parts[0].shape);s.fillArea(a,p.x+p.w/2,p.y+p.h/2);return {version:s.tex.version}})()`);
   await sleep(550);assert.equal(await run('FF.current.auditRepaints'),1,'One texture update per paint action, not per frame');assert.equal(await run('FF.current.paintReveal.active.value'),0);
   // Restore wrapper to prevent nested counters on subsequent colours.
   await run('FF.current.repaint=Object.getPrototypeOf(FF.current).repaint;void 0');
  }
  await until('FF.current.cDone');assert.equal(await run('FF.current.progress'),1);
 }
 if(process.env.FF_ALL_FLAGS==='1'){const audit=await run(`(async()=>{let count=0,emblems=0;const bad=[];for(const c of FF.world.catalog){await FF.flags.preloadPictures([c.flag]);const p=FF.paintPlan.prepare(c.flag),remaining=FF.flags.areas(c.flag).flatMap(a=>a.parts).filter(x=>!p.fixed.has(x));if(!remaining.length)bad.push(c.id);emblems+=p.overlays.length;count++;}return {count,emblems,bad}})()`);assert.equal(audit.count,195);assert.deepEqual(audit.bad,[]);console.log(JSON.stringify(audit));}
 assert.deepEqual(errors,[]);console.log(JSON.stringify({summary,shaderErrors:errors,completion:'India and Albania completed using only broad regions; one repaint per action'}));
 ws.close();await fetch(base+'/json/close/'+target.id);
})().catch(e=>{console.error(e);process.exit(1)});

// Landscape phone pointer regression: focus, nearby drops, tap placement and rejected drops.
const fs=require('fs'),assert=require('assert/strict');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const tabs=await(await fetch(`http://127.0.0.1:${process.env.FF_CDP_PORT||9805}/json/list`)).json(),ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let seq=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m.result);pending.delete(m.id)}if(m.method==='Runtime.exceptionThrown')console.log('ERROR',m.params.exceptionDetails.exception?.description)};const call=(method,params={})=>new Promise(r=>{pending.set(++seq,r);ws.send(JSON.stringify({id:seq,method,params}))});const run=async expression=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value};const until=async e=>{for(let i=0;i<800;i++){try{if(await run(e))return}catch{}await sleep(50)}throw Error('Timeout '+e)};const shot=async name=>{const r=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync('/private/tmp/'+name+'.png',Buffer.from(r.data,'base64'))};

await call('Runtime.enable');await call('Page.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});await call('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:'http://127.0.0.1:8080/?debug=1'});await until('window.FF?.debug?.panel&&FF.world?.catalog');for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x:800,y:365,button:'left',clickCount:1});await run('FF.audio.say=()=>Promise.resolve();void 0');assert.equal(await run('FF.world.catalog.length'),195);console.log(await run('Object.fromEntries(Object.entries(FF.world.countrySets).map(([r,c])=>[r,c.length]))'));
const raw=await run('JSON.stringify(FF.world.geometry)');
const cases=[['asia',['india','nepal','bhutan'],'bhutan'],['asia',['india','nepal','bhutan'],'nepal'],['oceania',['australia','fiji','kiribati'],'fiji'],['oceania',['australia','fiji','kiribati'],'kiribati']];
const send=async(type,p)=>{const b=await run(`(()=>{const b=FF.svg.getBoundingClientRect();return {x:b.left,y:b.top,s:b.height/720,ox:FF.OX}})()`);return call('Input.dispatchMouseEvent',{type,x:b.x+(p.x+b.ox)*b.s,y:b.y+p.y*b.s,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1})};
for(const [region,ids,id] of cases){
await run(`FF.debug.launch({region:'${region}',scene:'map3',countryIds:${JSON.stringify(ids)},level:'easy',skip:true})`);await sleep(700);
const home=await run(`(()=>{const s=FF.current,p=s.pieces.find(p=>p.cn.id==='${id}');return s.w.toStage(p.g.position)})()`);
await send('mousePressed',home);await sleep(750);
const state=await run(`(()=>{const s=FF.current,p=s.pieces.find(p=>p.cn.id==='${id}'),c=FF.geo.countries[p.cn.id],a=s.w.toStage(s.board.toWorld(c.bbox.x,c.bbox.y,.15)),b=s.w.toStage(s.board.toWorld(c.bbox.x+c.bbox.w,c.bbox.y+c.bbox.h,.15));return {zoom:s.board.viewScale,target:s.w.toStage(p.T),size:[Math.abs(a.x-b.x),Math.abs(a.y-b.y)],drag:p.drag}})()`);
console.log(id,state);assert.equal(state.drag,true);assert.ok(state.zoom>1);await shot('focus-phone-map-'+id);
for(let i=1;i<=18;i++){await send('mouseMoved',{x:home.x+(state.target.x+15-home.x)*i/18,y:home.y+(state.target.y-home.y)*i/18});await sleep(15)}
await send('mouseReleased',{x:state.target.x+15,y:state.target.y});await sleep(1300);
assert.equal(await run(`FF.current.pieces.find(p=>p.cn.id==='${id}').placed`),true,id+' near drop');assert.equal(await run('FF.current.board.viewScale'),1);await shot('focus-phone-map-'+id+'-restored');
}
// Tap-to-select must keep the close-up until the slot is tapped.
await run(`FF.debug.launch({region:'asia',scene:'map3',countryIds:['india','nepal','bhutan'],level:'easy'})`);await sleep(650);
let home=await run(`(()=>{const s=FF.current,p=s.pieces.find(p=>p.cn.id==='bhutan');return s.w.toStage(p.g.position)})()`);
await send('mousePressed',home);await send('mouseReleased',home);await sleep(750);
assert.ok(await run('FF.current.board.viewScale>1'));let target=await run(`FF.current.w.toStage(FF.current.pieces.find(p=>p.cn.id==='bhutan').T)`);
await send('mousePressed',target);await send('mouseReleased',target);await sleep(1700);assert.equal(await run(`FF.current.pieces.find(p=>p.cn.id==='bhutan').placed`),true);assert.equal(await run('FF.current.board.viewScale'),1);
// A rejected drop restores the original map and preserves the piece for another try.
home=await run(`(()=>{const s=FF.current,p=s.pieces.find(p=>p.cn.id==='nepal');return s.w.toStage(p.g.position)})()`);
await send('mousePressed',home);await sleep(700);await send('mouseMoved',{x:1100,y:650});await send('mouseReleased',{x:1100,y:650});await sleep(800);
assert.equal(await run(`FF.current.pieces.find(p=>p.cn.id==='nepal').placed`),false);assert.equal(await run('FF.current.board.viewScale'),1);
assert.equal(await run('JSON.stringify(FF.world.geometry)'),raw);console.log('Four small-country pointer drags, nearby drops, overview restoration and unchanged geographic outlines passed.');ws.close();})();

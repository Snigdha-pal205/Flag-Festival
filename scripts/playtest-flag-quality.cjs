/* Rendered regression: true mask guides, source SVG textures, exact hit tests, closed paint border. */
const fs=require('fs'),assert=require('assert/strict');
(async()=>{
 const tabs=await(await fetch('http://127.0.0.1:9805/json/list')).json();
 const tab=tabs.find(t=>t.id===process.env.FF_CDP_TARGET)||tabs.find(t=>t.type==='page');
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let seq=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m);pending.delete(m.id)}};
 const call=(method,params={})=>new Promise(r=>{const id=++seq;pending.set(id,r);ws.send(JSON.stringify({id,method,params}))});
 const run=async expression=>{const m=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(m.result.exceptionDetails)throw Error(m.result.exceptionDetails.exception.description);return m.result.result.value};
 await call('Page.navigate',{url:(process.env.FF_GAME_URL||'http://127.0.0.1:8080/')+'?debug=1'});
 for(let n=0;n<600;n++){if(await run('!!window.FF?.world?.catalog'))break;await new Promise(r=>setTimeout(r,100))}
 const report=await run(`(async()=>{
  const ids=${process.env.FF_ALL_FLAGS==='1'}?FF.world.catalog.filter(c=>FF.flags.data(c.flag).source).map(c=>c.flag):['armenia','united-kingdom','albania','japan'];
  const output=[];
  for(const id of ids){
   await FF.flags.preloadPictures([id]);const fd=FF.flags.data(id),tex=FF.three.flags.tex(id);
   const s=Object.create(FF.games.paint.prototype);Object.assign(s,{fd,paint:new Map(),cv:FF.three.flags.canvas(id,1536)});s.repaint();
   const w=s.cv.W,h=s.cv.H,cx=s.cv.c.getContext('2d'),rgba=cx.getImageData(0,0,w,h).data;
   const pixel=(x,y)=>Array.from(rgba.slice((y*w+x)*4,(y*w+x)*4+4));
   const dark=p=>p[0]<85&&p[1]<85&&p[2]<100&&p[3]>240;
   const border=[pixel(4,Math.floor(h/2)),pixel(w-5,Math.floor(h/2)),pixel(Math.floor(w/2),4),pixel(Math.floor(w/2),h-5)].every(dark);
   let samples=0,wrong=0;
   for(const part of fd.parts.filter(p=>p.shape.mask)){
    const sh=part.shape,im=FF.flags.pic(sh.src),cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;
    const x=cv.getContext('2d');x.drawImage(im,0,0);const a=x.getImageData(0,0,cv.width,cv.height).data;
    for(let yy=7;yy<cv.height;yy+=29)for(let xx=7;xx<cv.width;xx+=29){const expected=a[(yy*cv.width+xx)*4+3]>32;
      const actual=FF.three.flags.pictureContains(sh,sh.x+(xx+.1)/cv.width*sh.w,sh.y+(yy+.1)/cv.height*sh.h);samples++;if(expected!==actual)wrong++;
    }
   }
   output.push({id,border,samples,wrong,width:tex.image.width,source:FF.flags.markup(id).includes(FF.asset(fd.source)),anchors:fd.parts.filter(p=>p.shape.mask).every(p=>{const q=FF.three.flags.pictureAnchor(p.shape);return FF.three.flags.pictureContains(p.shape,q.x,q.y)}),png:['armenia','united-kingdom','albania','japan'].includes(id)?s.cv.c.toDataURL('image/png'):null});
  }return output;
 })()`);
 for(const r of report){if(r.png)fs.writeFileSync('/private/tmp/flag-quality-'+r.id+'.png',Buffer.from(r.png.split(',')[1],'base64'));delete r.png;assert(r.border,r.id+' border');assert.equal(r.wrong,0);assert.equal(r.width,1536);assert(r.source);assert(r.anchors,r.id+' hints must point to opaque artwork')}
 console.log(JSON.stringify(report));ws.close();
})().catch(e=>{console.error(e);process.exitCode=1});

/* Browser build helper: rasterize licensed SVG flags and derive complementary color parts.
   Geography is not involved. Every painted pixel belongs to exactly one part.
   Run FF_PREPARE_WORLD_FLAGS() via the local build browser; writes are handled by the Node driver. */
window.FF_PREPARE_WORLD_FLAGS=async function(){
 const catalog=await(await fetch('assets/world/catalog-source.json')).json(),output=[];
 const classify=(r,g,b)=>{const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;if(max<48)return 'black';if(d<30&&max>190)return 'white';if(d<25)return max<140?'black':'white';let h=max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d;h=(h*60+360)%360;return h<18||h>=345?'red':h<48?'orange':h<72?'yellow':h<174?'green':h<265?'blue':h<305?'purple':'pink'};
 const trace=(grid,w,h,group,sx,sy)=>{const edges=new Map(),add=(x,y,a,b)=>{const k=x+','+y;if(!edges.has(k))edges.set(k,[]);edges.get(k).push([a,b])},is=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&grid[y*w+x]===group;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(is(x,y)){if(!is(x,y-1))add(x,y,x+1,y);if(!is(x+1,y))add(x+1,y,x+1,y+1);if(!is(x,y+1))add(x+1,y+1,x,y+1);if(!is(x-1,y))add(x,y+1,x,y)}const rings=[];while(edges.size){const start=edges.keys().next().value;let q=start.split(',').map(Number),ring=[],count=0;do{ring.push(q);const key=q.join(','),next=edges.get(key);if(!next?.length)break;q=next.pop();if(!next.length)edges.delete(key);if(++count>w*h*6)throw Error('Contour loop')}while(q.join(',')!==start);if(ring.length<4)continue;ring=ring.filter((p,i,a)=>{const b=a[(i+a.length-1)%a.length],c=a[(i+1)%a.length];return (p[0]-b[0])*(c[1]-p[1])!==(p[1]-b[1])*(c[0]-p[0])});if(ring.length>=3)rings.push(ring.map(([x,y])=>[+(x*sx).toFixed(3),+(y*sy).toFixed(3)]))}return rings};
 // Raster antialiasing blends adjacent stripes into colours absent from the SVG.
 // Assign those pixels to the nearest declared source colour, while retaining their
 // original RGBA artwork. A blended edge must never become a separate paint task.
 const sourceClassifier=text=>{
  const swatch=document.createElement('canvas');swatch.width=swatch.height=1;
  const cx=swatch.getContext('2d',{willReadFrequently:true}),palette=[],seen=new Set();
  const tokens=['black',...(text.match(/#[0-9a-f]{3,8}\b/gi)||[]),
   ...Array.from(text.matchAll(/(?:fill|stroke)\s*[:=]\s*["']?([a-z]+|rgba?\([^)]*\))/gi),m=>m[1])];
  for(const token of tokens){
   cx.fillStyle='#010203';cx.fillStyle=token;
   if(cx.fillStyle==='#010203')continue;
   cx.clearRect(0,0,1,1);cx.fillRect(0,0,1,1);
   const [r,g,b,a]=cx.getImageData(0,0,1,1).data,key=[r,g,b].join(',');
   if(a===255&&!seen.has(key)){seen.add(key);palette.push({r,g,b,group:classify(r,g,b)});}
  }
  const cache=new Map();return(r,g,b)=>{
   const key=(r<<16)|(g<<8)|b;if(cache.has(key))return cache.get(key);
   let closest=null,distance=Infinity;
   for(const color of palette){const d=(r-color.r)**2+(g-color.g)**2+(b-color.b)**2;if(d<distance){distance=d;closest=color;}}
   const group=closest?.group||classify(r,g,b);cache.set(key,group);return group;
  };
 };
 for(const country of catalog){if(country.legacy)continue;const src='assets/world/flags/'+country.iso+'.svg';const text=await(await fetch(src)).text(),doc=new DOMParser().parseFromString(text,'image/svg+xml'),svg=doc.documentElement;const vb=(svg.getAttribute('viewBox')||'').split(/[ ,]+/).map(Number);const ow=vb[2]||parseFloat(svg.getAttribute('width'))||300,oh=vb[3]||parseFloat(svg.getAttribute('height'))||200;const pixelGroup=sourceClassifier(text);const fw=200*ow/oh,fh=200,W=1280,H=Math.max(64,Math.round(W*oh/ow));const image=new Image();image.src=src;await image.decode();const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,W,H);const original=ctx.getImageData(0,0,W,H),hist={};for(let i=0;i<original.data.length;i+=4){const a=original.data[i+3];if(a<128)continue;const [r,g,b]=original.data.slice(i,i+3),c=pixelGroup(r,g,b);hist[c]=(hist[c]||0)+1;}const colors=Object.keys(hist).sort((a,b)=>hist[b]-hist[a]);const total=Object.values(hist).reduce((a,b)=>a+b,0);const keep=colors.filter(c=>hist[c]>=total*.003).slice(0,6),colorMap={};colors.forEach(c=>colorMap[c]=keep.includes(c)?c:keep[0]);const groups={};keep.forEach(c=>groups[c]={pixels:new Uint8ClampedArray(original.data.length),hist:{},x:W,y:H,x1:0,y1:0});
 const ids=new Int16Array(W*H).fill(-1);for(let i=0;i<original.data.length;i+=4){if(!original.data[i+3])continue;const r=original.data[i],g=original.data[i+1],b=original.data[i+2],c=colorMap[pixelGroup(r,g,b)]||keep[0],group=groups[c],px=i/4,x=px%W,y=Math.floor(px/W);ids[px]=keep.indexOf(c);group.pixels.set(original.data.subarray(i,i+4),i);group.x=Math.min(group.x,x);group.y=Math.min(group.y,y);group.x1=Math.max(group.x1,x+1);group.y1=Math.max(group.y1,y+1);if(original.data[i+3]>240){const rgb=[r,g,b].map(x=>x.toString(16).padStart(2,'0')).join('');group.hist[rgb]=(group.hist[rgb]||0)+1;}}
 const gw=160,gh=Math.round(H/W*gw),grid=new Int16Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)grid[y*gw+x]=ids[Math.min(H-1,Math.floor((y+.5)*H/gh))*W+Math.min(W-1,Math.floor((x+.5)*W/gw))];const parts=[];
 for(let n=0;n<keep.length;n++){const c=keep[n],g=groups[c];if(g.x1<=g.x||g.y1<=g.y)continue;ctx.putImageData(new ImageData(g.pixels,W,H),0,0);const crop=document.createElement('canvas');crop.width=g.x1-g.x;crop.height=g.y1-g.y;crop.getContext('2d').drawImage(canvas,g.x,g.y,crop.width,crop.height,0,0,crop.width,crop.height);const hex='#'+Object.keys(g.hist).sort((a,b)=>g.hist[b]-g.hist[a])[0];let hit=trace(grid,gw,gh,n,fw/gw,fh/gh);const shape={t:'picture',src:'assets/world/parts/'+country.iso+'-'+c+'.png',x:g.x/W*fw,y:g.y/H*fh,w:(g.x1-g.x)/W*fw,h:(g.y1-g.y)/H*fh,mask:true,hit};if(!hit.length)delete shape.hit;parts.push({id:c,label:c+' piece',colour:c,hex,stripe:true,shape});output.push({file:shape.src,png:crop.toDataURL('image/png')});}
 output.push({country:country.id,flag:{name:country.name,w:fw,h:fh,parts,source:src}});
 }
 return output;
};

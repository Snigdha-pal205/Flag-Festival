/* Keep detailed symbols finished; only broad, child-sized colour regions need painting. */
(function(FF){
 'use strict';
 const cache=new Map();
 function outerComplexity(labels,label,W,x0,y0,x1,y1){
  const w=x1-x0+3,h=y1-y0+3,outside=new Uint8Array(w*h),queue=new Int32Array(w*h);
  let head=0,tail=1;outside[0]=1;
  const solid=(x,y)=>x>0&&y>0&&x<w-1&&y<h-1&&labels[(y+y0-1)*W+x+x0-1]===label;
  while(head<tail){const p=queue[head++],x=p%w,y=Math.floor(p/w);
   for(const [xx,yy] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){const q=yy*w+xx;if(xx<0||yy<0||xx>=w||yy>=h||outside[q]||solid(xx,yy))continue;outside[q]=1;queue[tail++]=q;}
  }
  let perimeter=0;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(solid(x,y)){
   const p=y*w+x;perimeter+=outside[p-1]+outside[p+1]+outside[p-w]+outside[p+w];
  }
  return perimeter*perimeter/Math.max(1,w*h-tail);
 }
 FF.paintPlan={
  prepare(id){
   if(cache.has(id))return cache.get(id);
   const fd=FF.flags.data(id),fixed=new Set(),overlays=[];
   for(const part of fd.parts){
    const sh=part.shape;
    if(['wheel','eagle','emblem','star','crescent'].includes(sh.t)||(sh.t==='picture'&&!sh.mask)){
     fixed.add(part);overlays.push({part});continue;
    }
    if(!sh.mask)continue;
    const im=FF.flags.pic(sh.src),W=192,H=Math.max(1,Math.round(W*sh.h/sh.w));
    const c=document.createElement('canvas');c.width=W;c.height=H;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,W,H);
    const rgba=ctx.getImageData(0,0,W,H).data,labels=new Int32Array(W*H).fill(-1),queue=new Int32Array(W*H),auto=[];
    let n=0,remaining=0;
    for(let seed=0;seed<labels.length;seed++){
     if(labels[seed]!==-1||rgba[seed*4+3]<64)continue;
     let head=0,tail=1,area=0,perimeter=0,x0=W,y0=H,x1=0,y1=0;queue[0]=seed;labels[seed]=n;
     while(head<tail){const p=queue[head++],x=p%W,y=Math.floor(p/W);area++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
      for(const [xx,yy] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
       const q=yy*W+xx;if(xx<0||yy<0||xx>=W||yy>=H||rgba[q*4+3]<64){perimeter++;continue;}
       if(labels[q]===-1){labels[q]=n;queue[tail++]=q;}
      }
     }
     const share=area/(W*H)*sh.w*sh.h/(fd.w*fd.h);
     const touches=sh.x+x0/W*sh.w<fd.w*.012||sh.y+y0/H*sh.h<fd.h*.012||sh.x+(x1+1)/W*sh.w>fd.w*.988||sh.y+(y1+1)/H*sh.h>fd.h*.988;
     // Edge-to-edge stripes/triangles remain paintable; interior detail and
     // small disconnected stars/lettering are already in their true colours.
     // Ignore internal holes when judging detail: Brazil's broad yellow diamond
     // surrounds a globe, but the diamond itself is still an easy paint region.
     auto[n]=share<.018||(!touches&&share<.35&&(share<.07||outerComplexity(labels,n,W,x0,y0,x1,y1)>55));
     if(!auto[n])remaining+=area;n++;
    }
    if(!auto.some(Boolean))continue;
    if(!remaining){fixed.add(part);overlays.push({part});continue;}
    // Preserve the source pixels, using coarse labels only to select components.
    const art=document.createElement('canvas');art.width=im.naturalWidth;art.height=im.naturalHeight;
    const ac=art.getContext('2d',{willReadFrequently:true});ac.drawImage(im,0,0);
    const pixels=ac.getImageData(0,0,art.width,art.height);
    for(let y=0;y<art.height;y++)for(let x=0;x<art.width;x++){
     const label=labels[Math.min(H-1,Math.floor(y/art.height*H))*W+Math.min(W-1,Math.floor(x/art.width*W))];
     if(!auto[label])pixels.data[(y*art.width+x)*4+3]=0;
    }
    ac.putImageData(pixels,0,0);overlays.push({part,art,labels,auto,W,H});
   }
   const anchors=new WeakMap();
   const plan={fixed,overlays,
    draw(ctx){for(const o of overlays){const s=o.part.shape;if(o.art)ctx.drawImage(o.art,s.x,s.y,s.w,s.h);else FF.three.flags.drawPart(ctx,o.part,o.part.hex);}},
    contains(x,y,hc){return overlays.some(o=>{const s=o.part.shape;if(!o.art)return s.t==='picture'?FF.three.flags.pictureContains(s,x,y):hc.isPointInPath(FF.three.flags.path(s),x,y);
     const u=Math.floor((x-s.x)/s.w*o.W),v=Math.floor((y-s.y)/s.h*o.H);return u>=0&&v>=0&&u<o.W&&v<o.H&&o.auto[o.labels[v*o.W+u]]&&FF.three.flags.pictureContains(s,x,y);
    });},
    anchor(part,hc){
     if(anchors.has(part))return anchors.get(part);
     const s=part.shape,b=FF.flags.shapeBox(s),path=s.mask?null:FF.three.flags.path(s);
     const valid=p=>(s.mask?FF.three.flags.pictureContains(s,p.x,p.y):hc.isPointInPath(path,p.x,p.y))&&!this.contains(p.x,p.y,hc);
     let best=s.mask?FF.three.flags.pictureAnchor(s):{x:b.x+b.w/2,y:b.y+b.h/2};
     if(!valid(best)){
      let distance=Infinity;
      for(let y=0;y<32;y++)for(let x=0;x<32;x++){
       const p={x:b.x+(x+.5)/32*b.w,y:b.y+(y+.5)/32*b.h},d=(x-15.5)**2+(y-15.5)**2;
       if(d<distance&&valid(p)){best=p;distance=d;}
      }
     }
     anchors.set(part,best);return best;
    }
   };
   cache.set(id,plan);if(cache.size>6)cache.delete(cache.keys().next().value);return plan;
  }
 };
})(window.FF);

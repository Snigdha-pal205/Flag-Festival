/* Shared transparent PNG art. Nine-slice rendering keeps toy rims round at any size. */
(function (FF) {
  'use strict';
  const P = FF.pngArt = { images: {}, progress: 0 };
  // Purpose, rather than scene, determines the visual weight of a board.
  P.roles = { primary:'sort-mat', secondary:'sort-tray', reference:'reference-panel', prompt:'prompt-panel' };
  const panelAssets = new Set(['board','card',...Object.values(P.roles)]);
  const ART = {};
  const textureCache = new Map(), panelCache = new Map();
  P.cacheStats = { textureHits:0, textureMisses:0, panelHits:0 };
  function trimTextures() {
    let pixels=0;
    textureCache.forEach(t=>{pixels+=t.image.width*t.image.height;});
    if(pixels<=16*1024*1024)return;
    const active=new Set();
    FF.three?.active?.scene.traverse(o=>{
      (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m?.map)active.add(m.map);});
    });
    for(const [key,t] of textureCache){
      if(pixels<=16*1024*1024||textureCache.size<=1)break;
      if(active.has(t))continue;
      pixels-=t.image.width*t.image.height;textureCache.delete(key);t.dispose();
    }
  }
  P.load = function () {
    if (!this.loading) this.loading = fetch(FF.asset('assets/ui/art.json')).then(r => {
      if (!r.ok) throw Error('Game artwork manifest could not load'); return r.json();
    }).then(data => {
      Object.assign(ART,data); let count=0;
      return Promise.all(Object.keys(ART).map(name => new Promise((resolve,reject) => {
        const image = new Image();
        image.onload=()=>{this.images[name]=image;this.progress=++count/Object.keys(ART).length;resolve(image);};
        image.onerror=()=>reject(Error('Game PNG could not load: '+name)); image.src=FF.asset('assets/ui/'+name+'.png');
      })));
    });
    return this.loading;
  };
  P.image = function (parent,name,x,y,w,h) {
    const g=FF.el('g',{'data-png-asset':name,'pointer-events':'none'},parent);
    const render=()=>{
      if(!g.isConnected)return;
      const a=ART[name],b=a.bounds;
      const crop=FF.el('svg',{x,y,width:w,height:h,viewBox:`${b[0]} ${b[1]} ${b[2]-b[0]} ${b[3]-b[1]}`,preserveAspectRatio:'none',overflow:'hidden'},g);
      FF.el('image',{href:FF.asset('assets/ui/'+name+'.png'),width:a.w,height:a.h},crop);
    };
    if(ART[name])render();else this.load().then(render);
    return g;
  };
  function slices(name,w,h,edge) {
    const b=ART[name].bounds,sw=b[2]-b[0],sh=b[3]-b[1];
    const cap=Math.floor(Math.min(sw,sh)*(name==='board'?.20:.14));
    const sx=[b[0],b[0]+cap,b[2]-cap,b[2]],sy=[b[1],b[1]+cap,b[3]-cap,b[3]];
    const dx=[0,edge,w-edge,w],dy=[0,edge,h-edge,h],out=[];
    for(let row=0;row<3;row++)for(let col=0;col<3;col++)out.push({sx:sx[col],sy:sy[row],sw:sx[col+1]-sx[col],sh:sy[row+1]-sy[row],x:dx[col],y:dy[row],w:dx[col+1]-dx[col],h:dy[row+1]-dy[row],centre:row===1&&col===1});
    return out;
  }
  function backing(ctx,name,w,h,edge) {
    // Generated PNGs can contain faint alpha in an otherwise solid center.
    // Seal only the inside, leaving the rounded exterior transparent.
    const inset=edge*.45;
    ctx.fillStyle=({'sort-mat':'#fff4d8','sort-tray':'#f3edfc',
      'reference-panel':'#fffdf5','prompt-panel':'#ffe9cf'})[name]||'#effaff';
    ctx.beginPath();ctx.roundRect(inset,inset,w-inset*2,h-inset*2,edge*.65);ctx.fill();
  }
  P.panel = function (parent,x,y,w,h,name='board') {
    const g=FF.el('g',{'data-png-panel':name,'pointer-events':'none'},parent);
    const render=()=>{
      if(!g.isConnected)return;
      const role=Object.keys(P.roles).find(role=>P.roles[role]===name);
      if(role)g.setAttribute('data-board-role',role);
      const edge=Math.min(({primary:24,secondary:18,reference:14,prompt:12})[role]||12,w*.2,h*.2);
      // Rasterize once at the actual display density and reuse identical panels.
      const density=Math.max(2,Math.min(3,Math.ceil((FF.svg.getBoundingClientRect().height/720)*(window.devicePixelRatio||1)*4)/4));
      const key=[name,w,h,edge,density].join(':');
      if(panelCache.has(key)){
        P.cacheStats.panelHits++;
        FF.el('image',{x,y,width:w,height:h,href:panelCache.get(key),preserveAspectRatio:'none'},g);return;
      }
      const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*density);canvas.height=Math.ceil(h*density);
      const ctx=canvas.getContext('2d');
      backing(ctx,name,canvas.width,canvas.height,edge*density);
      slices(name,canvas.width,canvas.height,edge*density).forEach(s=>{
        const x0=Math.round(s.x),y0=Math.round(s.y),x1=Math.round(s.x+s.w),y1=Math.round(s.y+s.h);
        ctx.drawImage(P.images[name],s.sx,s.sy,s.sw,s.sh,x0,y0,x1-x0,y1-y0);
      });
      const href=canvas.toDataURL('image/png');panelCache.set(key,href);
      if(panelCache.size>16)panelCache.delete(panelCache.keys().next().value);
      FF.el('image',{x,y,width:w,height:h,href,preserveAspectRatio:'none'},g);
    };
    if(this.images[name])render();else this.load().then(render);
    return g;
  };
  P.button = function (parent,name,x,y,size,label) {
    const g=FF.el('g',{transform:`translate(${x} ${y})`,role:'button',tabindex:0,'aria-label':label,class:'tappable png-picture-button'},parent);
    this.image(g,name,-size/2,-size/2,size,size).classList.add('png-button-face');
    FF.el('circle',{r:size*.48,fill:'transparent'},g);
    FF.el('circle',{r:size*.47,fill:'none',stroke:'#fff4aa','stroke-width':3,class:'png-focus','pointer-events':'none'},g);
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();g.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:-1}));}});
    return g;
  };
  P.texture = function (name,w=1024,h=512,frameOnly=false,edge=Math.min(w,h)*.08) {
    const key=[name,w,h,frameOnly,edge.toFixed(3)].join(':');
    if(textureCache.has(key)){
      const texture=textureCache.get(key);textureCache.delete(key);textureCache.set(key,texture);
      P.cacheStats.textureHits++;return texture;
    }
    P.cacheStats.textureMisses++;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    texture.userData.keep=true;textureCache.set(key,texture);trimTextures();
    const draw=()=>{
      const ctx=canvas.getContext('2d'),a=ART[name],b=a.bounds;
      if(panelAssets.has(name)&&!frameOnly)backing(ctx,name,w,h,edge);
      if(panelAssets.has(name))slices(name,w,h,edge).forEach(s=>{
        if(!frameOnly||!s.centre){
          const x0=Math.round(s.x),y0=Math.round(s.y),x1=Math.round(s.x+s.w),y1=Math.round(s.y+s.h);
          ctx.drawImage(this.images[name],s.sx,s.sy,s.sw,s.sh,x0,y0,x1-x0,y1-y0);
        }
      });
      else ctx.drawImage(this.images[name],b[0],b[1],b[2]-b[0],b[3]-b[1],0,0,w,h);
      texture.needsUpdate=true;
    };
    if(this.images[name])draw();else this.load().then(draw);
    return texture;
  };
  P.shortPrompt = {
    paintIntro:'Paint',pickColour:'Pick a color',colourHint:'Try this color',cardHelp:'Look here',
    itMatches:'A match!',lookFlag:'Look!',rainOh:'Let’s paint!',jigsawLook:'Look!',
    jigsawIntro:'Fit the pieces',jigsawHint:'Try here',catchIntro:'Catch!',catchHint:'Catch this flag',
    catchIndia:'A blue wheel!',buildIntro:'Build',buildHint:'Try this piece',buildWrong:'Try another piece',
    mapHint:'Try here',mapNearly:'Almost!',quizIntro:'Find the flag',revealAsk:'Find the flag',
    revealYes:'A match!',quizRight:'A match!'
  };
})(window.FF);

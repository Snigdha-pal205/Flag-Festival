/* PNG artwork and composition shared by the loading screen and opening act. */
(function (FF) {
  'use strict';
  const ART = {"badge": {"w": 2172, "h": 724, "bounds": [22, 0, 2169, 723]}, "loading-frame": {"w": 2172, "h": 724, "bounds": [24, 207, 2148, 517]}, "loading-fill": {"w": 2172, "h": 724, "bounds": [14, 241, 2158, 481]}, "start-button": {"w": 1254, "h": 1254, "bounds": [143, 21, 1111, 1254]}, "globe-stand": {"w": 1261, "h": 1247, "bounds": [190, 12, 1053, 1234]}, "space": {"w": 1672, "h": 941, "bounds": [0, 0, 1672, 941]}, "loading-overview": {"w": 1672, "h": 941, "bounds": [0, 0, 1672, 941]}, "loading-overview-v3": {"w": 1672, "h": 941, "bounds": [0, 0, 1672, 941]}, "loading-frame-v2": {"w": 2172, "h": 724, "bounds": [17, 257, 2154, 464]}, "loading-fill-v2": {"w": 2172, "h": 724, "bounds": [26, 300, 2146, 424]}, "loading-frame-v3": {"w": 2172, "h": 724, "bounds": [31, 272, 2142, 453]}, "play-orb": {"w": 1254, "h": 1254, "bounds": [26, 40, 1207, 1222]}};
  ART['loading-world-clean-v2']={w:1672,h:941,bounds:[0,0,1672,941]};
  ART['loading-fill-aqua']={w:2172,h:724,bounds:[26,300,2146,424]};
  const ROOT = 'assets/intro/';
  const E = FF.entrance = {
    progress: 0, images: {},
    load() {
      if (!this.loading) {
        const names = ['badge','loading-frame-v3','loading-fill-aqua','loading-world-clean-v2','space','play-orb','globe-stand']; let count = 0;
        this.loading = Promise.all(names.map(name => new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => { this.images[name] = image; this.progress = ++count / names.length; resolve(image); };
          image.onerror = () => reject(Error('Opening artwork could not load: '+name));
          image.src = FF.asset(ROOT + name + '.png');
        })));
      }
      return this.loading;
    },
    enter() { FF.introFrame = true; FF.layout(); },
    leave() { FF.introFrame = false; FF.layout(); },
    frame() {
      const portrait = FF.VW < 780;
      return portrait ? { portrait, characterX: 640, characterScale: 3.3, buttonX: 640, buttonY: 285, buttonScale: .65,
        question: { x: -FF.OX+18, y: 35, w: FF.VW-36, tail: 'left', center: true }, questionSize: 25,
        globeX: 714, globeY: 595, globeScale: .46, contactX: 610, flickX: 635, entryX: 575,
        focusX: 640, focusY: 340, focusScale: .77, captionY: 620 } :
        { portrait, characterX: 430, characterScale: 4.7, buttonX: 925, buttonY: 405, buttonScale: 1,
        question: { x: 210, y: 108, w: 450, tail: 'left' }, questionSize: 35,
        globeX: 873, globeY: 460, globeScale: 1, contactX: 660, flickX: 695, entryX: 465,
        focusX: 865, focusY: 395, focusScale: 1.12, captionY: 700 };
    },
    background(world, kind = 'loading-world-clean-v2', override) {
      world.bgName = null;
      const image = override || this.images[kind];
      const texture = image ? new THREE.Texture(image) : new THREE.TextureLoader().load(FF.asset(ROOT+kind+'.png'));
      texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true;
      world.scene.background = texture;
      const fit = world.fit.bind(world);
      world.fit = () => {
        fit();
        const screen = FF.VW/720, source = ART[kind].w/ART[kind].h;
        texture.repeat.set(Math.min(1,screen/source), Math.min(1,source/screen));
        texture.offset.set((1-texture.repeat.x)/2,(1-texture.repeat.y)/2); texture.updateMatrix();
      };
      world.fit();
    },
    async loadingArtwork() {
      await Promise.all([this.load(),FF.world.ready]);
      let previous=this.lastLoadingCountries||[];
      try { previous=JSON.parse(localStorage.getItem('ff-loading-countries')||'[]'); } catch (_) {}
      const pool=FF.world.catalog.filter(c=>!previous.includes(c.id));
      const countries=FF.shuffle(pool).slice(0,3);
      this.lastLoadingCountries=countries.map(c=>c.id);
      try { localStorage.setItem('ff-loading-countries',JSON.stringify(this.lastLoadingCountries)); } catch (_) {}
      const images=await Promise.all(countries.map(country=>new Promise((resolve,reject)=>{
        const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Loading flag unavailable'));
        image.src=FF.asset('assets/world/flags/'+country.iso+'.svg');
      })));
      const canvas=document.createElement('canvas');canvas.width=1672;canvas.height=941;
      const ctx=canvas.getContext('2d');ctx.drawImage(this.images['loading-world-clean-v2'],0,0,1672,941);
      const flag=(image,quad,width,height,hoist=false)=>{
        ctx.save();const [a,b,d]=quad;
        ctx.transform((b[0]-a[0])/width,(b[1]-a[1])/width,(d[0]-a[0])/height,(d[1]-a[1])/height,a[0],a[1]);
        const scale=Math.min(width/image.naturalWidth,height/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;
        const x=hoist?0:(width-w)/2,y=hoist?0:(height-h)/2;
        ctx.shadowColor='rgba(65,43,21,.15)';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
        ctx.drawImage(image,x,y,w,h);ctx.shadowColor='transparent';
        ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
        const shine=ctx.createLinearGradient(0,0,width,height);shine.addColorStop(0,'rgba(255,255,255,.17)');shine.addColorStop(.5,'rgba(255,255,255,0)');shine.addColorStop(1,'rgba(35,22,10,.08)');
        ctx.fillStyle=shine;ctx.fillRect(x,y,w,h);ctx.restore();
      };
      // Both left-hand puzzle displays are composed from real, changing flag art too.
      const puzzle=(image,matrix,loose)=>{
        const art=document.createElement('canvas');art.width=480;art.height=320;
        const ac=art.getContext('2d');ac.scale(2,2);ac.fillStyle='#fff7df';ac.fillRect(0,0,240,160);
        const fit=Math.min(240/image.naturalWidth,160/image.naturalHeight),w=image.naturalWidth*fit,h=image.naturalHeight*fit;
        ac.drawImage(image,(240-w)/2,(160-h)/2,w,h);
        const paths=[
          'M0 0H120V26C120 30 136 22 136 40C136 58 120 50 120 54V80H78C74 80 84 96 60 96C36 96 46 80 42 80H0Z',
          'M120 0H240V80H198C194 80 204 64 180 64C156 64 166 80 162 80H120V54C120 50 136 58 136 40C136 22 120 30 120 26Z',
          'M0 80H42C46 80 36 96 60 96C84 96 74 80 78 80H120V106C120 110 104 102 104 120C104 138 120 130 120 134V160H0Z',
          'M120 80H162C166 80 156 64 180 64C204 64 194 80 198 80H240V160H120V134C120 130 104 138 104 120C104 102 120 110 120 106Z'
        ];
        ctx.save();ctx.transform(...matrix);
        paths.forEach((d,i)=>{
          const path=new Path2D(d),col=i%2,row=Math.floor(i/2);
          ctx.save();ctx.translate((col?1:-1)*(loose?7:.8),(row?1:-1)*(loose?6:.8));
          ctx.save();ctx.translate(0,loose?5:2);ctx.fillStyle='#a76b28';ctx.shadowColor='rgba(70,40,13,.3)';ctx.shadowBlur=loose?5:2;ctx.shadowOffsetY=3;ctx.fill(path);ctx.restore();
          ctx.save();ctx.clip(path);ctx.drawImage(art,0,0,240,160);
          const shine=ctx.createLinearGradient(0,0,80,160);shine.addColorStop(0,'rgba(255,255,255,.22)');shine.addColorStop(.5,'rgba(255,255,255,0)');shine.addColorStop(1,'rgba(44,22,0,.1)');
          ctx.fillStyle=shine;ctx.fillRect(0,0,240,160);ctx.restore();
          ctx.strokeStyle='rgba(255,239,192,.75)';ctx.lineWidth=loose?2:1;ctx.stroke(path);ctx.restore();
        });ctx.restore();
      };
      puzzle(images[0],[1.15,-.12,.60,.65,70,440],true);
      puzzle(images[1],[.64,-.05,.18,1,218,653],false);
      // The easel uses one accurate flag; two different flags decorate the sky above it.
      flag(images[0],[[1366,385],[1566,398],[1328,532]],210,147);
      const poles=[[[1286,205],[1315,342]],[[1415,237],[1395,344]]];
      poles.forEach(([top,bottom])=>{
        ctx.strokeStyle='#70421f';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(...bottom);ctx.lineTo(...top);ctx.stroke();
        ctx.strokeStyle='#dfac51';ctx.lineWidth=2;ctx.stroke();
        ctx.fillStyle='#f5c55e';ctx.beginPath();ctx.arc(...top,4,0,Math.PI*2);ctx.fill();
      });
      flag(images[1],[[1287,211],[1379,223],[1303,275]],94,64,true);
      flag(images[2],[[1415,243],[1505,261],[1405,302]],92,62,true);
      return canvas;
    },
    sprite(parent, name, x, y, width, height, stretch = false) {
      const art = ART[name], [left, top, right, bottom] = art.bounds;
      const node = FF.el('svg', { x, y, width, height: height || width*(bottom-top)/(right-left),
        viewBox: `${left} ${top} ${right-left} ${bottom-top}`,
        preserveAspectRatio: stretch ? 'none' : 'xMidYMid meet', overflow: 'hidden',
        'data-png-asset': name }, parent);
      FF.el('image', { href: FF.asset(ROOT+name+'.png'), width: art.w, height: art.h }, node);
      return node;
    },
    badge(parent, x, y, width = 700) {
      const art = ART.badge, height = width*(art.bounds[3]-art.bounds[1])/(art.bounds[2]-art.bounds[0]);
      return this.sprite(parent, 'badge', x-width/2, y-height/2, width, height);
    },
    loadingBar(parent, x, y, width = 400) {
      const frame = ART['loading-frame-v3'], [left, top, right, bottom] = frame.bounds;
      const scale = width/(right-left), height=(bottom-top)*scale;
      const group = FF.el('g', { role: 'progressbar', 'aria-label': 'Loading game',
        'aria-valuemin': 0, 'aria-valuemax': 100, 'data-loading-width': width }, parent);
      this.sprite(group,'loading-frame-v3',x,y,width,height);
      const slot = { x:x+(70-left)*scale, y:y+(306-top)*scale, w:2032*scale, h:116*scale };
      const id=FF.uid('loading-fill-clip'),clip=FF.el('clipPath',{id,clipPathUnits:'userSpaceOnUse'},group);
      const reveal=FF.el('rect',{x:slot.x,y:slot.y,width:0,height:slot.h,rx:slot.h/2},clip);
      const fill=FF.el('g',{'clip-path':'url(#'+id+')'},group);
      this.sprite(fill,'loading-fill-aqua',slot.x,slot.y,slot.w,slot.h,true);
      return { group, set(value) {
        reveal.setAttribute('width',slot.w*value/100);
        group.setAttribute('aria-valuenow',Math.round(value));
      } };
    },
    startButton(parent) {
      const button=FF.el('g',{class:'arcade-start',role:'button',tabindex:0,'aria-label':'Start the puzzle'},parent);
      FF.el('circle',{class:'arcade-start-echo no-hit',r:128,fill:'none',stroke:'#8799ff','stroke-width':1.3},button);
      const orbit=FF.el('g',{class:'arcade-start-orbit no-hit'},button);
      FF.el('circle',{cx:126,cy:0,r:2.5,fill:'#d7dfff'},orbit);
      const glow=FF.el('g',{class:'arcade-start-glow no-hit'},button);
      this.sprite(glow,'play-orb',-117,-117,234,234);
      const face=FF.el('g',{class:'arcade-start-face'},button);
      this.sprite(face,'play-orb',-117,-117,234,234);
      FF.el('circle',{r:133,fill:'transparent'},button);
      return button;
    },
    globeStand(parent) {
      const T = THREE, art = ART['globe-stand'];
      const texture = new T.Texture(this.images['globe-stand']);
      texture.colorSpace = T.SRGBColorSpace; texture.needsUpdate = true;
      const stand = new T.Group(); stand.name = 'Painted PNG globe stand'; parent.add(stand);
      // Assemble source-image regions without changing the circular meridian.
      // The compact stem/base keep the complete globe inside the safe screen area.
      const part = (rect, width, height, x, y) => {
        const map = texture.clone();
        map.offset.set(rect[0]/art.w, 1-(rect[1]+rect[3])/art.h);
        map.repeat.set(rect[2]/art.w,rect[3]/art.h); map.needsUpdate = true;
        const material = FF.three.ownMat(new T.MeshBasicMaterial({ map, transparent: true, alphaTest: .03, depthWrite: false, toneMapped: false }));
        const mesh = new T.Mesh(new T.PlaneGeometry(width,height),material);
        mesh.position.set(x,y,-.14); stand.add(mesh);
      };
      const unit = 1.75/419;
      part([174,0,896,970],896*unit,970*unit,unit,31*unit);
      part([583,956,99,139],.31,.435,.035,-1.94);
      part([390,1055,470,192],1.50,.613,.013,-2.09);
      return stand;

    }
  };
})(window.FF);

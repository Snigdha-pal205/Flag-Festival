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
        this.loading = Promise.all(names.map(name => FF.assets.image(ROOT+name+'.png').then(image=>{
          this.images[name]=image;this.progress=++count/names.length;return image;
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
      if(window.FF_BOOT_CANVAS){
        this.lastLoadingCountries=window.FF_BOOT_COUNTRIES.slice();
        const canvas=window.FF_BOOT_CANVAS;window.FF_BOOT_CANVAS=null;return canvas;
      }
      await Promise.all([this.load(),FF.world.ready]);
      return window.FFComposeLoading.call(this,this.images['loading-world-clean-v2'],FF.world.catalog.map(c=>({id:c.id,url:'assets/world/flags/'+c.iso+'.svg'})),path=>FF.assets.image(path));

    },
    sprite(parent, name, x, y, width, height, stretch = false) {
      const art = ART[name], [left, top, right, bottom] = art.bounds;
      const node = FF.el('svg', { x, y, width, height: height || width*(bottom-top)/(right-left),
        viewBox: `${left} ${top} ${right-left} ${bottom-top}`,
        preserveAspectRatio: stretch ? 'none' : 'xMidYMid meet', overflow: 'hidden',
        'data-png-asset': name }, parent);
      const image=FF.el('image',{width:art.w,height:art.h},node);
      FF.assets.image(ROOT+name+'.png').then(ready=>{if(node.isConnected)image.setAttribute('href',ready.src)}).catch(()=>{});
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

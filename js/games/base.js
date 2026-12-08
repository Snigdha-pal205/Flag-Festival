/* Flag Festival — shared base for 3D scenes and the five games */
(function (FF) {
  'use strict';
  const T = THREE;
  const F3 = FF.three;
  FF.games = FF.games || {};

  /* A scene that owns a 3D world (shown on the canvas) plus a flat HUD layer */
  class Scene3D extends FF.Scene {
    constructor(args) {
      super(args);
      this.layer = { top: FF.el('g', {}, this.root) };
      this.handlers = null;
    }
    setWorld(w) {
      if (this.w && this.w !== w) this.w.dispose();
      this.w = w;
      F3.active = w;
      return w;
    }
    /* stage-pixel pointer input on the 3D world. h: {down(p) → true if used, move(p), up(p)} */
    input(h) {
      this.handlers = h;
      if (this._inputOn) return;
      this._inputOn = true;
      let downId = null, pendingMove = null;
      const flushMove = () => {
        if (!pendingMove || downId === null) return;
        const e = pendingMove; pendingMove = null;
        this.handlers?.move?.(FF.toLocal(e), e);
      };
      this.onCleanup(FF.addTick(flushMove));
      this.listen(FF.svg, 'pointerdown', e => {
        if (downId !== null || FF.drag.active) return;
        const p = FF.toLocal(e);
        downId = e.pointerId;
        const used = this.handlers && this.handlers.down && this.handlers.down(p, e);
        if (!used) { this.pokeAt(p); downId = null; }
      });
      this.listen(window, 'pointermove', e => { if (e.pointerId !== downId) return; e.preventDefault(); pendingMove=e; }, { passive: false });
      const up = e => { if (e.pointerId !== downId) return; if(pendingMove){pendingMove=e;flushMove();} downId = null; this.handlers && this.handlers.up && this.handlers.up(FF.toLocal(e), e); };
      this.listen(window, 'pointerup', up);
      this.listen(window, 'pointercancel', up);
    }
    pokeAt(p) {
      if (!this.w || !this.w.chars || !this.w.chars.length) return false;
      const hit = this.w.pick(p.x, p.y, this.w.chars.map(c => c.root));
      if (hit && hit.object.userData.char) { hit.object.userData.char.poke(); return true; }
      return false;
    }
    /* tween a camera to a new place */
    moveCamera(pos, look, dur) {
      const cam = this.w.camera, w = this.w;
      const p0 = cam.position.clone(), l0 = w.look.clone();
      const p1 = new T.Vector3(...pos), l1 = new T.Vector3(...look);
      return this.tween(dur || 1, k => { cam.position.lerpVectors(p0, p1, k); w.look.lerpVectors(l0, l1, k); cam.lookAt(w.look); }, FF.ease.inOut);
    }
    // A readable impact beat, independent of camera/input coordinates.
    reaction(at,kind='snap',stage=false) {
      const p=stage?at:this.w.toStage(at),reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const g=FF.el('g',{class:'no-hit','data-reaction':kind,'aria-hidden':'true'},this.layer.top);
      const color=kind==='retry'?'#bda4ed':kind==='paint'?'#b6f4ff':'#ffe59a';
      const halo=FF.el('circle',{cx:p.x,cy:p.y,r:14,fill:color,opacity:.24},g);
      const ring=FF.el('circle',{cx:p.x,cy:p.y,r:15,fill:'none',stroke:color,'stroke-width':4},g);
      const stars=[];
      if(!reduce&&kind!=='retry')for(let i=0;i<6;i++){
        const node=FF.el('g',{},g);FF.pngArt.image(node,'star',-8,-8,16,16);
        stars.push({node,angle:i*Math.PI/3-.4});
      }
      this.tween(reduce?.22:.72,(k,t)=>{
        halo.setAttribute('r',14+35*k);halo.setAttribute('opacity',.24*(1-t));
        ring.setAttribute('r',15+(reduce?9:48)*k);ring.setAttribute('opacity',1-t);
        stars.forEach(({node,angle})=>{
          const r=18+55*k,scale=Math.sin(Math.PI*t)*1.15;
          node.setAttribute('transform',`translate(${p.x+Math.cos(angle)*r} ${p.y+Math.sin(angle)*r}) rotate(${t*70}) scale(${scale})`);
        });
      },FF.ease.out).then(()=>g.remove());
    }
    destroy() {
      super.destroy();
      if (this.w) { if (F3.active === this.w) F3.active = null; this.w.dispose(); this.w = null; }
    }
  }
  FF.Scene3D = Scene3D;

  /* front-view festival world: camera at z=10, 1 unit = 100 stage px on the plane z = 0 */
  FF.frontWorld = function (o) {
    o = o || {};
    const bg = o.focus ? 'river-meadow.png' : 'festival.jpg';
    const w = new F3.World(Object.assign({ cam: [0, 3.3, 10.9], look: [0, -0.45, 0], sun: [9, 13, 8], shadowExt: 14, bg, shadowGround: -3.4 }, o));
    if (o.festival === true) F3.festival(w, Object.assign({ groundY: -3.4, pathZ: o.pathZ === undefined ? -1.2 : o.pathZ }, o.ground || {}));
    return w;
  };
  /* stage pixel → world point on plane z (front worlds) */
  FF.S2W = (w, sx, sy, z) => w.atZ(sx, sy, z || 0);

  class GameBase extends Scene3D {
    constructor(args) {
      super(args);
      this.country = args.country;
      this.flagId = args.country.flag;
      this.fd = FF.flags.data(this.flagId);
      this.level = args.level || 'easy';
      this.ctx = FF.ctxFor(this.country);
      this.finished = false;
    }
    /* the animal friend, standing on the ground at stage x, sized to `height` world units */
    makeFriend(w, x, y, z, height, o) {
      // No animal characters are shown any more: the friend stays only as an invisible,
      // silent placeholder so the game code that moves it keeps working.
      const f = F3.chars.add(w, 'pip', Object.assign({}, o, { poke: false, shadow: false }));   // invisible: no big picture to load
      f.setHeight(height || 2.2).place(x, y, z);
      f.root.visible = false;
      f.friend = null;              // no animal sounds
      this.friend = f;
      return f;
    }
    praise() { return FF.say('praise', this.ctx, { hold: 900 }); }
    finish(delay) {
      if (this.finished) return;
      this.finished = true;
      if (this.hints) this.hints.stop();
      this.after(delay || 0, () => { this.args.done && this.args.done(); });
    }
    /* ghost hand showing the move: from → to (stage pixels), twice */
    showMove(from, to, o) {
      o = o || {};
      if (this._handBusy) return;
      this._handBusy = true;
      const h = FF.hud.hand(this.layer.top);
      const run = n => {
        if (!this.alive) return;
        h.setAttribute('opacity', 0);
        this.tween(0.25, k => { h.setAttribute('opacity', k); h.setAttribute('transform', `translate(${from.x} ${from.y}) scale(${1.15 - k * 0.15})`); })
          .then(() => this.wait(250))
          .then(() => this.tween(1.1, k => h.setAttribute('transform', `translate(${FF.lerp(from.x, to.x, k).toFixed(1)} ${(FF.lerp(from.y, to.y, k) - Math.sin(k * Math.PI) * 40).toFixed(1)})`), FF.ease.inOut))
          .then(() => this.wait(350))
          .then(() => this.tween(0.25, k => h.setAttribute('opacity', 1 - k)))
          .then(() => { if (n > 1) run(n - 1); else { h.remove(); this._handBusy = false; } });
      };
      run(o.times || 2);
    }
    pointAt(p) {
      const h = FF.hud.hand(this.layer.top);
      let t = 0;
      const stop = this.tick(dt => {
        t += dt;
        h.setAttribute('transform', `translate(${p.x} ${(p.y + 8 + Math.sin(t * 8) * 8).toFixed(1)})`);
        h.setAttribute('opacity', t > 2.6 ? Math.max(0, 1 - (t - 2.6) * 3) : 1);
        if (t > 3) { stop(); h.remove(); }
      });
    }
    banner(text, y, size) {
      const g = FF.el('g', { class: 'no-hit' }, this.layer.top);
      const inner = FF.el('g', {}, g);
      FF.hud.title(inner, text, 0, 0, size || 100, { seed: text.length * 13 });
      g.setAttribute('transform', `translate(640 ${y || 170})`);
      this.tween(0.5, k => inner.setAttribute('transform', `scale(${(0.2 + 0.8 * k).toFixed(3)}) rotate(${((1 - k) * -12).toFixed(1)})`), FF.ease.backBig);
      return g;
    }
    friendRunOff(dir, dur) {
      const f = this.friend; if (!f) return Promise.resolve();
      f.turn(dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      f.setBase('march');
      const x0 = f.root.position.x;
      return this.tween(dur || 1.4, k => { f.root.position.x = x0 + dir * k * 12; }, FF.ease.in);
    }
    /* the real flag on a card, always on screen, so children can copy it */
    referenceCard(x, y, w) {
      w = w || 260;
      const fd = this.fd;
      const fw = w - 36, fh = Math.min(fw * fd.h / fd.w, 150);
      const fs = Math.min(fw / fd.w, fh / fd.h);
      const H = fd.h * fs + 36;
      const g = FF.el('g', { transform: `translate(${x} ${y})` }, this.layer.top);
      const inner = FF.el('g', {}, g);
      FF.hud.panel(inner, 0, 0, w, H, { stroke: '#5a3214', sw: 5, r: 22 });
      const u = FF.flags.use(inner, this.flagId, (w - fd.w * fs) / 2, 18, fd.w * fs, fd.h * fs);
      this.tween(0.5, k => inner.setAttribute('transform', `translate(${w / 2} ${H / 2}) scale(${(0.3 + 0.7 * k).toFixed(3)}) translate(${-w / 2} ${-H / 2})`), FF.ease.back);
      return g;
    }
  }
  FF.games.GameBase = GameBase;

  /* glossy jar of paint */
  FF.paintPot = function (w, hex) {
    const g = new T.Group();
    const mat=F3.ownMat(new T.MeshBasicMaterial({map:FF.pngArt.texture('paint-pot',512,512),color:hex,transparent:true,alphaTest:.08,side:T.DoubleSide,toneMapped:false}));
    // Multiplying the white PNG by pure black erases every painted highlight.
    // Retain the original gloss so dark jars still read as rounded objects.
    mat.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        #ifdef USE_MAP
          float gloss = smoothstep(0.78, 0.99, max(sampledDiffuseColor.r, max(sampledDiffuseColor.g, sampledDiffuseColor.b)));
          diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.012) * sampledDiffuseColor.rgb);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75), gloss * 0.32);
        #endif
      `);
    };
    const paint=F3.mesh(new T.PlaneGeometry(1.08,1.13),mat,0,.565,0,1,1,1,g);
    paint.quaternion.copy(w.camera.quaternion);
    g.userData.paint = paint;
    g.scale.setScalar(1);
    g.traverse(n => { if (n.isMesh) n.userData.pot = g; });
    return g;
  };
})(window.FF);

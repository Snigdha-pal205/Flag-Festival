/* Flag Jigsaw — arrange four flag pieces on the board. Any piece can be moved until the flag is complete. */
(function (FF) {
  'use strict';
  const T = THREE;
  const F3 = FF.three;

  class Jigsaw extends FF.games.GameBase {
    start() {
      FF.audio.music('calm');
      const w = this.setWorld(FF.frontWorld({ focus: true }));
      const fd = this.fd;
      const grid = [2, 2];   // always 4 pieces (a 2 × 2 cut) — a little challenge, never more
      const H = Math.min(3.1, 4.8 * fd.h / fd.w), W = H * fd.w / fd.h;
      const s = this.s = W / fd.w;
      const cx = -1.25, cy = -0.1;
      const BL = this.BL = new T.Vector3(cx - W / 2, cy - H / 2, 0);
      this.W = W; this.H = H;
      this.loose = [];
      this.ready = false;

      // The same glossy PNG rim as the piece tray, with the true jigsaw outline inside.
      F3.Cy(w.scene, 0.1, 3.4 + cy + H / 2 + 0.5, F3.toy('#c98a4b', { rough: 0.3 }), BL.x - 0.35, (-3.4 + cy + H / 2 + 0.5) / 2, -0.05);
      F3.S(w.scene, 0.18, F3.toy('#ffcf3a', { rough: 0.15 }), BL.x - 0.35, cy + H / 2 + 0.55, -0.05);
      const b = 0.22;
      const frameW=W+2*b,frameH=H+2*b;
      const frameMat=F3.ownMat(new T.MeshBasicMaterial({map:FF.pngArt.texture(FF.pngArt.roles.primary,1024,Math.round(1024*frameH/frameW),true,1024*b/frameW),transparent:true,alphaTest:.08,toneMapped:false}));
      F3.mesh(new T.PlaneGeometry(frameW,frameH),frameMat,cx,cy,.1,1,1,1,w.scene);
      const back = F3.B(w.scene, W, H, 0.06, F3.toy('#fff3d9', { rough: 0.7 }), cx, cy, -0.1); back.receiveShadow = true;

      const cuts = F3.flags.cutGrid(fd, grid[0], grid[1], (Math.random() * 1e6) | 0);
      const outline = F3.canvasTex(1024, Math.round(1024 * fd.h / fd.w), (ctx, width, height) => {
        ctx.scale(width / fd.w, height / fd.h);
        ctx.strokeStyle = '#8d6546';
        ctx.lineWidth = 2.3;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        cuts.forEach(c => {
          const [first, ...edge] = c.shape.getPoints(16);
          ctx.moveTo(first.x, fd.h - first.y);
          edge.forEach(p => ctx.lineTo(p.x, fd.h - p.y));
          ctx.closePath();
        });
        ctx.stroke();
      });
      const mat = F3.ownMat(new T.MeshBasicMaterial({ map: outline, transparent: true, depthWrite: false, toneMapped: false }));
      this.guides = new T.Mesh(new T.PlaneGeometry(W, H), mat);
      this.guides.position.set(cx, cy, -0.055);
      this.guides.visible = false;
      w.scene.add(this.guides);

      this.makeFriend(w, -5.3, -3.4, -0.4, 2.1);
      this.friend.turn(0.4);
      FF.pip.show(80, 706, 0.95);
      FF.pip.spot = { x: 150, bottom: 742, w: 420, tail: 'left' };   // under the frame, beside Pip — never on the pieces

      // A shallow tray on the right holds the pieces.
      const z = 0.7;
      const tl = w.atZ(881, 180, z), br = w.atZ(1171, 575, z);
      F3.pieceTray(w.scene, tl, br, z);

      const order = FF.shuffle(cuts.slice());
      const cols = grid[0], rows = grid[1];
      const cw = (br.x - tl.x) / cols, ch = (tl.y - br.y) / rows;
      this.pieces = order.map((pc, k) => {
        const ci = k % cols, ri = Math.floor(k / cols);
        const g = new T.Group();
        g.add(F3.flags.pieceMesh(fd, pc, this.flagId));
        w.scene.add(g);
        const hs = Math.min(s * 0.92, 0.85 * cw / pc.pw, 0.85 * ch / pc.ph);
        const P = Object.assign(pc, { g, hs, home: new T.Vector3(tl.x + cw * (ci + 0.5) + FF.rand(-0.08, 0.08), tl.y - ch * (ri + 0.5), z), hr: FF.rand(-0.3, 0.3), placed: false });
        P.target = new T.Vector3(BL.x + pc.cx * s, BL.y + pc.cy * s, 0.0);
        g.position.copy(P.target); g.scale.setScalar(s); g.visible = false;
        g.traverse(o => { if (o.isMesh) o.userData.piece = P; });
        return P;
      });

      let drag = null;
      const move = p => {
        if (!drag) return;
        if (!drag.moved && Math.hypot(p.x - drag.x, p.y - drag.y) < 6) return;
        drag.moved = true;
        const P = drag.piece;
        P.placed = false;
        P.g.position.copy(w.atZ(p.x + drag.dx, p.y + drag.dy, 1.2));
        P.g.scale.setScalar(s);
        P.g.rotation.set(0, 0, 0);
      };
      this.input({
        down: p => {
          if (!this.ready || this.done) return false;
          const hit = w.pick(p.x, p.y, this.pieces.filter(piece => !piece.moving).map(piece => piece.g));
          if (!hit) return false;
          const P = hit.object.userData.piece;
          const center = w.toStage(P.g.position);
          FF.audio.sfx('pick'); this.hints.reset();
          drag = {
            piece: P, x: p.x, y: p.y, dx: center.x - p.x, dy: center.y - p.y, moved: false,
            position: P.g.position.clone(), scale: P.g.scale.x, angle: P.g.rotation.z, placed: P.placed
          };
          this.dragging = true;
          return true;
        },
        move,
        up: (p, e) => {
          if (!drag) return;
          if (e.type !== 'pointercancel') move(p);
          const { piece: P, moved, position, scale, angle, placed } = drag;
          drag = null;
          this.dragging = false;
          if (!moved) return;
          if (e.type === 'pointercancel') {
            P.placed = placed;
            P.g.position.copy(position);
            P.g.scale.setScalar(scale);
            P.g.rotation.z = angle;
          } else this.drop(P);
        }
      });

      this.hints = new FF.Hints(this, {
        point: () => { const P = this.next(); if (!P) return; FF.say('jigsawHint', this.ctx); this.pointAt(w.toStage(P.g.position)); },
        glow: () => { const P = this.next(); if (P) this.glowSlot(P); },
        show: () => { const P = this.next(); if (P && !drag) this.showMove(w.toStage(P.g.position), w.toStage(P.target)); }
      });
      this.hints.stop();
      this.openPuzzle();
    }
    async openPuzzle() {
      const w = this.w;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const flag = F3.flags.add(w, null, this.flagId, this.H, { pole: false, amp: 0.04, still: reduced });
      flag.group.position.set(this.BL.x, this.BL.y + this.H, 0.10);
      const strike = w.toStage(new T.Vector3(this.BL.x + this.W / 2, this.BL.y + this.H / 2, 0.10));
      const perched = { x: strike.x + 150, y: Math.max(155, strike.y - 152) };
      const offstage = 1280 + FF.OX + 125;
      const fx = FF.el('g', { class: 'jigsaw-storm no-hit', 'aria-hidden': 'true' }, this.layer.top);
      const bolt = FF.el('g', { class: 'jigsaw-lightning', visibility: 'hidden', fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, fx);
      const d = `M${perched.x - 55} ${perched.y + 34} L${strike.x + 64} ${strike.y - 70} L${strike.x + 94} ${strike.y - 65} L${strike.x} ${strike.y}`;
      FF.el('path', { d, stroke: '#4a2d72', 'stroke-width': 18, opacity: 0.78 }, bolt);
      FF.el('path', { d, stroke: '#ffcc67', 'stroke-width': 10 }, bolt);
      FF.el('path', { d, stroke: '#fff6d5', 'stroke-width': 4 }, bolt);
      const cloud = FF.el('g', { visibility: 'hidden' }, fx);
      FF.el('image', { href: 'assets/chars/grumble-anim/01.webp', x: -117, y: -81, width: 234, height: 162 }, cloud);
      FF.say('jigsawLook', this.ctx);

      await this.wait(1250);
      if (!this.alive) return;
      cloud.setAttribute('visibility', 'visible');
      if (reduced) FF.place(cloud, perched.x, perched.y);
      else await this.tween(0.82, k => FF.place(cloud, FF.lerp(offstage, perched.x, k), perched.y - Math.sin(Math.PI * k) * 24), FF.ease.inOut);
      await this.wait(230);
      if (!this.alive) return;

      bolt.setAttribute('visibility', 'visible');
      FF.audio.sfx('thunderlet');
      flag.group.visible = false;
      this.guides.visible = true;
      const separated = this.pieces.map(P => {
        P.g.visible = true;
        return P.target.clone().add(new T.Vector3(P.i ? 0.20 : -0.20, P.j ? -0.19 : 0.19, 0.27));
      });
      if (reduced) {
        this.pieces.forEach((P, i) => P.g.position.copy(separated[i]));
        await this.wait(500);
      } else {
        await this.tween(0.32, k => this.pieces.forEach((P, i) => P.g.position.lerpVectors(P.target, separated[i], k)));
        await this.tween(0.84, k => {
          FF.place(cloud, FF.lerp(perched.x, offstage, k), perched.y - k * 60);
          bolt.setAttribute('opacity', Math.max(0, 1 - k * 5));
          this.pieces.forEach((P, i) => {
            P.g.position.lerpVectors(separated[i], P.home, k);
            P.g.position.y += Math.sin(Math.PI * k) * (0.19 + P.j * 0.12);
            P.g.scale.setScalar(FF.lerp(this.s, P.hs, k));
            P.g.rotation.z = P.hr * k;
          });
        }, FF.ease.inOut);
      }
      if (!this.alive) return;
      fx.remove();
      this.pieces.forEach(P => {
        P.g.position.copy(P.home);
        P.g.scale.setScalar(P.hs);
        P.g.rotation.z = P.hr;
      });
      this.ready = true;
      await FF.say('jigsawIntro', this.ctx);
      if (!this.alive || this.done) return;
      this.hints.stopped = false;
      this.hints.reset();
    }
    next() { return this.pieces.find(p => !p.placed); }
    glowSlot(P) {
      if (this._glow) this.w.scene.remove(this._glow);
      const pts = P.shape.getPoints(10).map(p => new T.Vector3(this.BL.x + p.x * this.s, this.BL.y + p.y * this.s, 0));
      const mat = F3.ownMat(new T.MeshStandardMaterial({ color: '#ffe08a', emissive: '#ffb21f', emissiveIntensity: 0.8 }));
      const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 120, 0.035, 6, true), mat);
      this.w.scene.add(m); this._glow = m;
      const stop = this.w.onUpdate((dt, t) => { mat.emissiveIntensity = 0.5 + Math.sin(t * 7) * 0.5; if (!m.parent) stop(); });
    }
    back(P) {
      P.moving = true;
      const p0 = P.g.position.clone(), s0 = P.g.scale.x;
      this.tween(0.5, kk => { P.g.position.lerpVectors(p0, P.home, kk); P.g.scale.setScalar(FF.lerp(s0, P.hs, kk)); P.g.rotation.z = FF.lerp(0, P.hr, kk); }, FF.ease.back).then(() => { P.moving = false; });
    }
    drop(P) {
      const w = this.w, point = w.toStage(P.g.position), cell = w.atZ(point.x, point.y, 0);
      const target = w.toStage(P.target);
      const onBoard = cell.x >= this.BL.x && cell.x <= this.BL.x + this.W &&
        cell.y >= this.BL.y && cell.y <= this.BL.y + this.H;
      const fits = onBoard && Math.hypot(point.x - target.x, point.y - target.y) < 52;
      this.loose = this.loose.filter(piece => piece !== P);
      if (onBoard && !fits) this.loose.push(P);
      // Keep the last loose piece on top when pieces overlap.
      this.loose.forEach((piece, i) => {
        const center = w.toStage(piece.g.position);
        piece.g.position.copy(w.atZ(center.x, center.y, 0.12 + i * 0.05));
      });
      if (!onBoard) { this.back(P); return; }
      if (!fits) { FF.audio.sfx('tap'); return; }

      P.placed = true;
      P.moving = true;
      if (this._glow) { w.scene.remove(this._glow); this._glow = null; }
      const start = P.g.position.clone();
      const complete = this.pieces.every(piece => piece.placed);
      if (complete) this.done = true;
      this.tween(0.18, k => P.g.position.lerpVectors(start, P.target, k)).then(() => {
        P.moving = false;
        FF.audio.sfx('clunk');
        F3.burst(w, P.target.clone().setZ(0.4), ['#ffd23f', '#ffffff', '#3fcf5a'], 10, 2);
        if (complete) this.complete();
        else if (!this.done && Math.random() < 0.6) this.praise();
      });
    }
    async complete() {
      this.hints.stop();
      const w = this.w;
      FF.audio.sfx('stitch'); this.after(260, () => FF.audio.sfx('stitch'));
      await this.wait(700);
      if (!this.alive) return;
      // the mended flag waves
      const f = F3.flags.add(w, null, this.flagId, this.H, { pole: false, amp: 0.05 });
      f.group.position.set(this.BL.x, this.BL.y + this.H, 0.12);
      this.pieces.forEach(p => w.scene.remove(p.g));
      FF.audio.sfx('drumroll', 0.6); FF.audio.sfx('cheer');
      F3.confetti(w, new T.Vector3(-1.2, 4.5, 0.5), 10, 2, 100);
      FF.pip.say(this.country.name + '!', { key: 'country_' + this.country.id, hold: 700 });
      await this.wait(2200);
      if (!this.alive) return;
      this.finish(300);
    }
  }
  FF.games.jigsaw = Jigsaw;
})(window.FF);

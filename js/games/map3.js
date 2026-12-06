/* Regional map with removable country pieces.
   The pieces wait on the right; each is dragged (or tapped, then the map tapped) into its
   own slot, exactly like the single-piece map puzzle. All placed → done.                   */
(function (FF) {
  'use strict';
  const T = THREE;
  const F3 = FF.three;

  class MapThree extends FF.games.GameBase {
    start() {
      FF.audio.music('calm');
      const w = this.setWorld(new F3.World({ cam: [0.6, 10.6, 6.9], look: [0.6, 0, 0.75], fov: 42, sun: [3, 14, 7], shadowExt: 10, bg: 'ocean.jpg', focus: true, shadowGround: -0.34 }));
      const ids = this.args.countries.map(c => c.id);
      const k = this.k = 0.0105;
      const board = this.board = F3.mapkit.board(w, { x: -1.75, z: 0.55, k, missing: ids, labels: false, glow: false });
      FF.story.progress.hide();
      FF.pip.show(84, 704, 1.0);
      FF.pip.spot = { x: 160, bottom: 742, w: 470, tail: 'left' };   // the sea under the board, beside Pip

      // the pieces, one under the other on the right, each on a little stand with its flag
      const rowsZ = this.args.countries.length === 2 ? [-1.25, 1.65] : [-2.15, 0.25, 2.65];
      this.pieces = FF.shuffle(this.args.countries.slice()).map((cn, i) => {
        const c = FF.geo.countries[cn.id];
        const z = rowsZ[i];
        const ped = F3.group(w.scene, 4.95, 0, z);
        F3.Cy(ped, 1.12, 0.11, F3.toy('#523778'), 0, 0.04, 0);
        F3.Cy(ped, 1.05, 0.18, F3.toy('#9567b0'), 0, 0.12, 0).receiveShadow = true;
        F3.Cy(ped, 1.09, 0.07, F3.toy('#fff1dc'), 0, 0.22, 0).receiveShadow = true;
        // the country's flag on a little pole just left of its stand (clear of everything), leaning
        // back towards the camera so the whole flag is seen properly from above
        const fl = F3.flags.add(w, null, cn.flag, 0.62, { poleLen: 1.25, amp: 0.05, maxW: 1.0 });
        fl.group.position.set(2.95, 0.05, z + 0.15);
        fl.group.rotation.x = -0.85;
        const g = F3.mapkit.piece(w, cn.id, k);
        // Enlarge a piece uniformly while it waits on its stand.
        const P = { cn, g, stand: ped, flag: fl.group, hs: Math.min(1.75 / (c.bbox.w * k), 1.35 / (c.bbox.h * k), 6), placed: false, sel: false };
        ped.userData.piece = P;
        P.home = new T.Vector3(4.95, 0.3, z);
        P.T = board.center(cn.id);
        P.tol = Math.max(0.75, 0.22 * Math.max(c.bbox.w, c.bbox.h) * k);
        g.position.copy(P.home); g.scale.setScalar(P.hs);
        g.traverse(o => { if (o.isMesh) o.userData.piece = P; });
        return P;
      });
      w.onUpdate((dt, t) => this.pieces.forEach((P, i) => {
        if (!this.ready || P.drag || P.placed || P.moving) return;
        P.g.position.y = P.home.y + Math.abs(Math.sin(t * 2 + i)) * 0.12;
        P.g.userData.inner.position.y = P.sel ? Math.abs(Math.sin(t * 6)) * 0.25 : 0;
      }));
      // a small country shown big on its stand stays a flat piece (not a tall block)
      w.onUpdate(() => this.pieces.forEach(P => { if (!P.placed) P.g.scale.y = Math.min(P.g.scale.x, 1.2); }));

      let D = null;
      this.input({
        down: p => {
          if (this.finished || !this.ready) return false;
          const ready = this.pieces.filter(q => !q.placed && !q.moving);
          const hit = w.pick(p.x, p.y, ready.map(q => q.g));
          const stand = hit ? null : w.pick(p.x, p.y, ready.map(q => q.stand));
          const P = hit?.object.userData.piece || stand?.object.parent.userData.piece;
          if (P) {
            FF.audio.sfx('pick'); this.hints.reset();
            board.highlight(P.cn.id);
            const q = w.atY(p.x, p.y, P.g.position.y);
            D = { P, sx: p.x, sy: p.y, moved: false,
              off: new T.Vector3(P.g.position.x-q.x, 0, P.g.position.z-q.z).multiplyScalar(1.06/P.g.scale.x) };
            P.drag = true;
            const s0 = P.g.scale.x, y0 = P.g.position.y;
            this.tween(0.16, kk => {
              if (!P.drag) return; // Release/return animations own the piece after pointer-up.
              P.g.scale.setScalar(FF.lerp(s0, 1.06, kk));
              if (!D?.moved) P.g.position.y = FF.lerp(y0, 1.0, kk);
            });
            return true;
          }
          const sel = this.pieces.find(q => q.sel && !q.placed);
          if (sel) { this.tapPlace(sel, p); return true; }
          return false;
        },
        move: p => {
          if (!D) return;
          if (!D.moved && Math.hypot(p.x - D.sx, p.y - D.sy) > 8) {
            D.moved = true;
            this.pieces.forEach(q => { q.sel = false; });
          }
          const q = w.atY(p.x, p.y, 1.0);
          D.P.g.position.set(q.x + D.off.x, 1.0, q.z + D.off.z);
        },
        up: (p, e) => {
          if (!D) return;
          const { P, moved } = D; D = null; P.drag = false;
          if (e.type === 'pointercancel') {
            board.highlight(this.pieces.find(q => q.sel)?.cn.id);
            this.backHome(P, false);
            return;
          }
          if (!moved) {                                    // a tap: pick this piece, then tap the map
            const was = P.sel;
            this.pieces.forEach(q => { q.sel = false; });
            P.sel = !was;
            board.highlight(P.sel ? P.cn.id : null);
            this.backHome(P, false);
            return;
          }
          this.tryDrop(P, p);
        }
      });

      this.hints = new FF.Hints(this, {
        point: () => { const P = this.next(); if (!P) return; FF.say('mapHint', this.ctx); this.pointAt(w.toStage(P.T)); },
        glow: () => { const P = D?.P || this.next(); if (P) board.highlight(P.cn.id); },
        show: () => { const P = this.next(); if (P && !D) this.showMove(w.toStage(P.g.position), w.toStage(P.T)); }
      });
      this.hints.stop();
      (async () => {
        if (this.args.fromGlobe) await this.arriveFromGlobe();
        if (!this.alive) return;
        this.ready = true;
        board.highlight(this.next()?.cn.id);
        await FF.say('map3Put', {}, { noBubble: true });
        if (!this.alive || this.finished) return;
        this.hints.stopped = false; this.hints.reset();
      })();
    }
    async arriveFromGlobe() {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const cover = FF.el('rect', { x: -3000, y: 0, width: 7280, height: 720, fill: '#174e6c', class: 'no-hit' }, FF.layers.top);
      this.onCleanup(() => cover.remove());
      FF.pip.hide();
      this.pieces.forEach(P => { P.g.visible = P.stand.visible = P.flag.visible = false; });
      await this.tween(reduce ? 0.22 : 0.6, k => {
        cover.setAttribute('opacity', 1 - k);
        if (!reduce) {
          this.w.camera.zoom = FF.lerp(1.13, 1, k);
          this.w.camera.updateProjectionMatrix();
        }
      }, FF.ease.inOut);
      cover.remove();
      await Promise.all(this.pieces.map(async (P, i) => {
        if (!reduce && i) await this.wait(i * 275);
        const from = P.T.clone();
        P.g.visible = true;
        P.g.position.copy(from);
        P.g.scale.setScalar(1);
        this.board.highlight(P.cn.id);
        if (!reduce) FF.audio.sfx('pop', 0.7);
        await this.tween(reduce ? 0.18 : 0.75, (k, time) => {
          P.g.position.set(FF.lerp(from.x, P.home.x, k),
            FF.lerp(from.y, P.home.y, k) + (reduce ? 0 : Math.sin(time * Math.PI) * 1.45), FF.lerp(from.z, P.home.z, k));
          P.g.scale.setScalar(FF.lerp(1, P.hs, k));
          P.g.scale.y = Math.min(P.g.scale.x, 1.2);
          if (time >= 0.72) {
            P.stand.visible = P.flag.visible = true;
            const size = FF.lerp(0.8, 1, (time - 0.72) / 0.28);
            P.stand.scale.setScalar(size);
            P.flag.scale.setScalar(size);
          }
        }, FF.ease.inOut);
      }));
      FF.pip.show(84, 704, 1);
    }
    next() { return this.pieces.find(P => P.sel && !P.placed) || this.pieces.find(P => !P.placed); }
    backHome(P, boing) {
      if (boing) FF.audio.sfx('boing');
      P.moving = true;
      const p0 = P.g.position.clone(), s0 = P.g.scale.x;
      this.tween(0.4, kk => { P.g.position.lerpVectors(p0, P.home, kk); P.g.scale.setScalar(FF.lerp(s0, P.hs, kk)); }, FF.ease.inOut).then(() => { P.moving = false; });
    }
    nearSlot(P, point) {
      // Measure from the whole true outline, not just the country's centre.
      // The forgiving margin is in real screen pixels, so it stays useful on phones.
      const scale = Math.max(.1, FF.svg.getBoundingClientRect().height / 720);
      const margin = Math.min(110, Math.max(40, 44/scale));
      const q = this.w.atY(point.x, point.y, .15);
      if (FF.geo.contains(P.cn.id, (q.x-this.board.ox)/this.k, (q.z-this.board.oz)/this.k)) return true;
      const key = FF.VW+':'+this.w.camera.zoom;
      if (P.outlineKey !== key) {
        P.outlineKey = key;
        P.screenRings = FF.geo.countries[P.cn.id].polygons.flatMap(polygon => polygon.map(ring =>
          ring.map(([x,y]) => this.w.toStage(this.board.toWorld(x,y,.15)))));
      }
      return P.screenRings.some(ring => ring.some((a, i) => {
        const b = ring[(i+1)%ring.length], dx=b.x-a.x, dy=b.y-a.y;
        const t = FF.clamp(((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy || 1),0,1);
        return Math.hypot(point.x-a.x-t*dx, point.y-a.y-t*dy) <= margin;
      }));
    }
    tryDrop(P, pointer) {
      const centre = this.w.toStage(new T.Vector3(P.g.position.x,.15,P.g.position.z));
      if (this.nearSlot(P, centre) || (pointer && this.nearSlot(P, pointer))) { this.snap(P); return; }
      this.board.highlight(null);
      this.backHome(P, true);
      if (P.g.position.x < 3.0) FF.say('mapNearly', {});
    }
    tapPlace(P, p) {
      this.hints.reset();
      if (this.nearSlot(P, p)) {
        P.sel = false; P.moving = true;
        const p0 = P.g.position.clone(), s0 = P.g.scale.x;
        const top = P.T.clone().setY(1.2);
        this.tween(0.55, kk => { P.g.position.lerpVectors(p0, top, kk); P.g.position.y += Math.sin(kk * Math.PI) * 1.2; P.g.scale.setScalar(FF.lerp(s0, 1.04, kk)); P.g.rotation.y = 0; }, FF.ease.inOut)
          .then(() => { P.moving = false; this.snap(P); });
      } else { FF.audio.sfx('boing'); FF.say('mapNearly', {}); }
    }
    snap(P) {
      const w = this.w;
      P.placed = true; P.sel = false;
      this.hints.reset();
      const p0 = P.g.position.clone(), s0 = P.g.scale.x;
      this.tween(0.42, kk => { P.g.position.lerpVectors(p0, P.T, kk); P.g.scale.setScalar(FF.lerp(s0, 1, kk)); P.g.rotation.y = 0; }, FF.ease.out).then(() => {
        if (!this.alive) return;
        FF.audio.sfx('clunk');
        this.reaction(P.T,'snap');
        w.scene.remove(P.g);
        const node = this.board.fill(P.cn.id);
        this.tween(0.4, kk => node.scale.y = 1 + Math.sin(kk * Math.PI) * 0.35);
        F3.burst(w, P.T.clone().setY(0.4), ['#ffd23f', '#ff4d6d', '#3d9bff', '#7cdb5a'], 22, 3.2);
        P.landed = true;
        if (this.pieces.every(q => q.landed)) this.allDone();
        else if (this.next()) {
          this.board.highlight(this.next().cn.id);
          FF.say('mapHello', FF.ctxFor(P.cn), { noBubble: true });
        }
      });
    }
    async allDone() {
      this.hints.stop();
      FF.audio.sfx('cheer');
      F3.confetti(this.w, new T.Vector3(-1.5, 5, 0.5), 14, 4, 140);
      this.banner('WELL DONE!', 150, 96);
      FF.pip.cheer();
      await FF.say('map3Done', {}, { hold: 600 });
      this.finish(400);
    }
  }
  FF.games.map3 = MapThree;
})(window.FF);

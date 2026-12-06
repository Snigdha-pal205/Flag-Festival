/* Flag Festival — globe opening, activity introductions, and the final flag challenge. */
(function (FF) {
  'use strict';
  const T = THREE;
  const F3 = FF.three;
  const H = FF.hud;
  const S = FF.story = {};
  const GAME_NAMES = { paint: 'Paint', build: 'Build', jigsaw: 'Puzzle', catch: 'Catch' };
  const GAME_LINES = { paint: 'stepPaint', build: 'stepBuild', jigsaw: 'stepJigsaw', catch: 'stepCatch' };

  const REGIONS = {
    asia: { name: 'South Asia', lat: 23, lon: 85 },
    africa: { name: 'North Africa', lat: 16, lon: 29 }
  };
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // NASA Blue Marble, NASA/GSFC Earth Observatory (local 2048 × 1024 texture).
  const globeMap = new T.TextureLoader().load('assets/bg/globe-blue-marble.png');
  globeMap.colorSpace = T.SRGBColorSpace;
  globeMap.anisotropy = 8;
  globeMap.userData.keep = true;

  S.Opening = class extends FF.Scene3D {
    start() {
      FF.entrance.enter();
      this.presentation = FF.entrance.frame();
      document.body.classList.add('story-opening', 'intro-space');
      this.onCleanup(() => {
        document.body.classList.remove('story-opening', 'intro-space');
        FF.pip.char.directed = false;
        FF.pip.char.reset();
        FF.audio.duck(false);
        FF.entrance.leave();
      });
      FF.ui.showTop(false);
      FF.audio.stopMusic();
      const w = this.setWorld(new F3.World({ fog: false }));
      FF.entrance.background(w, 'space');
      const globe = this.globe = F3.group(w.scene);
      const tilt = F3.group(globe);
      const earth = this.earth = new T.Mesh(new T.SphereGeometry(1.75, 96, 64),
        F3.ownMat(new T.MeshStandardMaterial({ map: globeMap, roughness: .34, metalness: .08,
          emissive: '#12213a', emissiveIntensity: .14 })));
      earth.name = 'NASA Blue Marble Earth';
      tilt.add(earth);
      w.sun.intensity = 1.8;
      // Separate painted PNG stand with a PNG-textured Earth rotating inside it.
      this.stand = FF.entrance.globeStand(globe);
      // A soft blue atmospheric edge makes the globe read as a polished sphere.
      const atmosphere = new T.Mesh(new T.SphereGeometry(1.79, 64, 40), F3.ownMat(new T.ShaderMaterial({
        transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending,
        vertexShader: `varying vec3 surfaceNormal; varying vec3 surfacePosition;
          void main(){surfaceNormal=normalize(mat3(modelMatrix)*normal);
            vec4 world=modelMatrix*vec4(position,1.);surfacePosition=world.xyz;
            gl_Position=projectionMatrix*viewMatrix*world;}`,
        fragmentShader: `varying vec3 surfaceNormal; varying vec3 surfacePosition;
          void main(){float rim=pow(1.-abs(dot(normalize(surfaceNormal),normalize(cameraPosition-surfacePosition))),3.);
            gl_FragColor=vec4(.20,.55,1.,rim*.35);}`
      })));
      atmosphere.name = 'Soft atmospheric rim'; globe.add(atmosphere);
      globe.visible = false;
      const frame = this.presentation;
      let globeX = frame.globeX, globeY = frame.globeY;
      const at = (x, y) => globe.position.copy(w.atZ(x, y, 0));
      at(globeX, globeY);
      earth.rotation.y = 0.55;
      const guide = FF.pip, rio = guide.char;
      rio.reset();
      rio.directed = true;
      guide.show(frame.characterX, 1420, frame.characterScale);
      const reduce = reducedMotion();
      const motion = (time, fn, ease) => this.tween(reduce ? Math.min(0.25, time) : time, fn, ease);
      const look = (x, y, duration) => {
        const fromX = rio.lookX, fromY = rio.lookY;
        return motion(duration, k => rio.look(FF.lerp(fromX, x, k), FF.lerp(fromY, y, k)), FF.ease.inOut);
      };
      const handAt = (x, y, z) => w.toStage(globe.localToWorld(new T.Vector3(frame.portrait ? x*.7 : x, frame.portrait ? y-.2 : y, z)));
      const { region } = this.args;
      const destination = REGIONS[region];
      const relayout = () => {
        if (!this.alive) return;
        Object.assign(frame, FF.entrance.frame());
        globeX = frame.globeX; globeY = frame.globeY;
        if (this.waitingForYes) {
          guide.show(frame.characterX, 770, frame.characterScale);
          guide.spot = frame.question;
          guide.say('Kya… khelega puzzle?', { displayOnly: true, size: frame.questionSize, hold: 60000 });
          FF.place(this.startGroup, frame.buttonX, frame.buttonY, frame.buttonScale);
        }
      };
      FF.onLayout.add(relayout); this.onCleanup(() => FF.onLayout.delete(relayout));
      (async () => {
        await this.wait(1200);
        FF.audio.music('festival');
        FF.audio.sfx('pop');
        await motion(2.1, (k, time) => {
          const overshoot = reduce ? 0 : Math.sin(time * Math.PI) * k * 12;
          guide.y = FF.lerp(1420, 770, k) - overshoot;
          rio.lean = Math.sin(time * Math.PI) * -.085;
          rio.entry = -overshoot / 70;
          guide.place();
        }, FF.ease.inOut);
        await motion(0.45, (k, time) => {
          rio.entry = reduce ? 0 : Math.sin(Math.PI * 2 * time) * (1 - time) * 1.1;
        }, FF.ease.linear);
        rio.play('lookaround');
        await look(-0.84, -.08, .29);
        await this.wait(160);
        await look(.84, -.04, .44);
        await this.wait(160);
        await look(0, 0, .25);
        await this.wait(1850);
        rio.playClip('idle', true);
        guide.spot = frame.question;
        rio.questionAct = true;
        await Promise.all([
          guide.say('Kya… khelega puzzle?', { key: 'puzzleOpening', size: frame.questionSize, hold: 60000, acting: true }),
          this.wait(2100)
        ]);
        if (!this.alive) return;
        rio.questionAct = false;
        this.invitationFinished = true;
        clearTimeout(guide._hideT);
        await this.wait(300);
        const agreed = await this.askToPlay();
        if (!agreed || !this.alive) return;
        guide.clearBubble();
        globe.visible = true;
        FF.audio.sfx('whoosh');
        const introScale = guide.s;
        await motion(.95, k => {
          guide.s = FF.lerp(introScale, (frame.portrait ? 2.6 : 3.7) * .95, k);
          guide.x = FF.lerp(frame.characterX, frame.entryX, k); guide.place();
          rio.look(.67 * k, .16 * k);
          globe.scale.setScalar(Math.max(0.001, k*frame.globeScale));
          at(FF.lerp(globeX+180, globeX, k), globeY + (1 - k) * 180);
        }, FF.ease.out);
        rio.play('push');
        // Wind up before moving. The eyes stay on the globe as the shoulder pulls back.
        await motion(.34, k => {
          rio.brace = k;
          rio.lean = -.13 * k;
          guide.x = FF.lerp(frame.entryX, frame.entryX-12, k); guide.place();
          rio.gesture(handAt(-1.34, -1.03, .45), .22 * k, -.5 * k);
        }, FF.ease.inOut);
        // Make contact, then snap the wrist across the surface to launch the spin.
        await motion(.29, k => {
          guide.x = FF.lerp(frame.entryX-12, frame.contactX, k); guide.place();
          rio.brace = 1 - k;
          rio.lean = FF.lerp(-.13, .14, k);
          rio.gesture(handAt(-1.05, -1.36, .34), FF.lerp(.22, 1, k), -.5);
        }, FF.ease.in);
        // The palm plants on the rim briefly before the wrist accelerates through it.
        await motion(.11, k => {
          rio.lean = FF.lerp(.14, .164, k);
          rio.gesture(handAt(-1.05, -1.36, .34), 1, -.5);
        }, FF.ease.out);
        FF.audio.sfx('tap');
        await motion(.15, k => {
          guide.x = FF.lerp(frame.contactX, frame.flickX, k); guide.place();
          rio.lean = FF.lerp(.164, .205, k);
          rio.gesture(handAt(FF.lerp(-1.05,-.70,k), FF.lerp(-1.36,-1.50,k), FF.lerp(.34,.56,k)), 1, FF.lerp(-.5, 1, k));
          earth.rotation.y = FF.lerp(.55, -.22, k);
          globe.rotation.z = -.045 * k;
        }, FF.ease.in);
        FF.audio.sfx('whoosh');
        FF.audio.duck(true);
        const spinTitle = H.text(this.layer.top, 'Where will we go?', 640, 108, frame.portrait ? 29 : 44,
          { fill: '#fff3d4', stroke: '#571726' });
        const endAngle = -Math.PI / 2 - T.MathUtils.degToRad(destination.lon) - (reduce ? 0 : Math.PI * 14);
        const spinStart = -.22, tickCount = 44;
        let lastTick = 0;
        this.spinDuration = reduce ? .25 : 8.2;
        this.spinTicks = [];
        // Constant angular drag: fast launch, steadily increasing tick intervals,
        // zero angular velocity at the exact geographical destination.
        await motion(8.2, (k, time) => {
          this.spinProgress = time;
          earth.rotation.y = FF.lerp(spinStart, endAngle, k);
          tilt.rotation.x = T.MathUtils.degToRad(destination.lat) * k;
          const follow = FF.ease.inOut(Math.min(1, time * 8.2 / .68));
          guide.x = FF.lerp(frame.flickX, frame.portrait ? 565 : 455, follow);
          guide.y = FF.lerp(770, frame.portrait ? 1050 : 770, follow);
          guide.s = FF.lerp((frame.portrait ? 2.6 : 3.7) * .95, (frame.portrait ? 2.3 : 3.35) * .95, follow); guide.place();
          rio.lean = .205 * (1 - follow);
          rio.gesture(handAt(-.70, FF.lerp(-1.50, -1.68, follow), .56), 1 - follow, 1 - follow);
          rio.look(.75, -.10);
          // Let the hand release before the globe moves into its hero position.
          const focus = FF.ease.inOut(FF.clamp((time * 8.2 - .7) / 1.1, 0, 1));
          globe.scale.setScalar(FF.lerp(frame.globeScale,frame.focusScale,focus));
          at(FF.lerp(globeX, frame.focusX, focus), FF.lerp(globeY, frame.focusY, focus));
          globe.rotation.z = reduce ? 0 : -.025 * Math.exp(-time * 32) * Math.cos(time * 90);
          const tick = Math.floor(k * tickCount);
          if (!reduce && tick > lastTick) {
            FF.audio.sfx('globeTick', { speed: 1 - time });
            this.spinTicks.push({ progress: time, angle: earth.rotation.y });
            lastTick = tick;
          }
          spinTitle.setAttribute('opacity', 1 - FF.clamp((time - .84) / .16, 0, 1));
        }, k => 1 - (1 - k) * (1 - k));
        this.spinProgress = 1;
        spinTitle.remove();
        FF.audio.duck(false);
        FF.audio.sfx('globeStop');
        rio.play('happy');
        FF.audio.sfx('sparkle');
        // The stop point is at the centre of the visible hemisphere.
        const marker = F3.S(globe, 0.092, F3.ownMat(new T.MeshBasicMaterial({ color: '#fff0a6' })), 0, 0, 1.76);
        const ring = new T.Mesh(new T.RingGeometry(0.13, 0.15, 32),
          F3.ownMat(new T.MeshBasicMaterial({ color: '#ffdf73', transparent: true, side: T.DoubleSide })));
        ring.position.z = 1.79;
        globe.add(ring);
        const up = this.tick((dt, t) => {
          ring.scale.setScalar(1 + 0.19 * Math.sin(t * 5));
          ring.material.opacity = 0.73 + 0.19 * Math.cos(t * 5);
        });
        const caption = H.text(this.layer.top, destination.name, frame.focusX, frame.captionY, frame.portrait ? 29 : 36, { fill: '#fff1ca', stroke: '#000000' });
        await this.wait(1150);
        up();
        marker.visible = false;
        ring.visible = false;
        const cover = FF.el('rect', { x: -3000, y: 0, width: 7280, height: 720, fill: '#174e6c', opacity: 0 }, this.layer.top);
        FF.audio.sfx('whoosh');
        await motion(0.58, (k, time) => {
          if (time > 0.15) guide.hide();
          caption.setAttribute('opacity', 1 - k);
          globe.scale.setScalar(frame.focusScale + k * 2.2);
          at(FF.lerp(frame.focusX, 640, k), FF.lerp(frame.focusY, 360, k));
          cover.setAttribute('opacity', Math.max(0, (k - 0.3) / 0.7));
        }, FF.ease.inOut);
        if (this.alive) this.args.done();
      })();
    }

    askToPlay() {
      if (!this.invitationFinished) throw Error('The spoken invitation must finish before the play button');
      this.waitingForYes = true;
      const group = this.startGroup = FF.el('g', { class: 'opening-yes', opacity: 0 }, this.layer.top);
      const frame = this.presentation;
      FF.place(group, frame.buttonX, frame.buttonY, frame.buttonScale);
      const button = FF.entrance.startButton(group);
      this.tween(.7, k => { group.setAttribute('opacity', k); FF.place(group, frame.buttonX, frame.buttonY+20-k*20, frame.buttonScale); }, FF.ease.out);
      return new Promise(resolve => {
        let accepted = false;
        this.onCleanup(() => { this.waitingForYes = false; resolve(false); });
        const accept = async () => {
          if (accepted || !this.alive) return;
          accepted = true; this.waitingForYes = false;
          button.setAttribute('aria-disabled', 'true'); button.removeAttribute('tabindex');
          FF.audio.init();
          FF.audio.sfx('yes'); FF.pip.char.play('happy');
          await this.tween(.38, k => {
            group.setAttribute('opacity', 1 - k);
            group.setAttribute('transform', `translate(${frame.buttonX} ${frame.buttonY}) scale(${frame.buttonScale*(1+k*.12)})`);
          }, FF.ease.out);
          group.remove();
          resolve(true);
        };
        this.listen(button, 'pointerup', event => {
          if (event.button !== 0) return;
          event.stopPropagation(); accept();
        });
        this.listen(button, 'keydown', event => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault(); accept();
        });
      });
    }
  };

  const progress = S.progress = {
    show(countries) {
      this.hide();
      const g = this.g = FF.el('g', { class: 'no-hit', 'aria-label': 'Flag activity progress' }, FF.layers.ui);
      const width = 492, left = (1280 - width) / 2;
      H.panel(g, left, 12, width, 68, { role:'prompt' });
      this.slots = countries.map((country, i) => {
        const x = left + 9 + i * 158;
        const highlight = FF.el('rect', { x, y: 20, width: 158, height: 51, rx: 15, fill: '#ffe09a', opacity: 0 }, g);
        FF.el('text', { x: x + 79, y: 43, 'text-anchor': 'middle', 'font-size': 22, class: 'title-font', fill: '#542f26' }, g).textContent = country.name;
        const dots = Array.from({ length: 4 }, (_, j) =>
          FF.el('circle', { cx: x + 51 + j * 19, cy: 60, r: 5.5, fill: '#efd9ba', stroke: '#a8754e', 'stroke-width': 1.5 }, g));
        return { id: country.id, highlight, dots };
      });
    },
    update(id, completed) {
      this.slots?.forEach(slot => {
        slot.highlight.setAttribute('opacity', slot.id === id ? 1 : 0);
        if (slot.id !== id || completed === undefined) return;
        slot.dots.forEach((dot, i) => {
          dot.setAttribute('fill', i < completed ? '#52965c' : '#efd9ba');
          dot.setAttribute('stroke', i < completed ? '#367342' : '#a8754e');
        });
      });
    },
    hide() { this.g?.remove(); this.g = null; this.slots = null; }
  };

  S.StepIntro = class extends FF.Scene3D {
    start() {
      const { country, game } = this.args;
      progress.update(country.id);
      this.setWorld(FF.frontWorld({ focus: true }));
      FF.pip.hide();
      const tracker = progress.g;
      tracker?.setAttribute('visibility','hidden');
      this.onCleanup(() => tracker?.setAttribute('visibility','visible'));
      const title = FF.el('g', { 'aria-label': country.name, class: 'country-round-title' }, this.layer.top);
      const colors = [...new Set(FF.flags.data(country.flag).parts.map(part => part.hex))];
      const primary = colors.find(color => !/^#(ffffff|000000)$/i.test(color)) || '#2f9cf0';
      const size = country.name.length > 11 ? 91 : country.name.length > 8 ? 105 : 132;
      H.title(title, country.name, 640, 345, size, { fill: primary, seed: 12, spacing: 2 });
      H.text(title, GAME_NAMES[game], 640, 429, 36, { fill: '#fff9df', stroke: '#385b72' });
      FF.el('path', { d: 'M440 475 H600 M680 475 H840', stroke: '#fff5cc', 'stroke-width': 3,
        'stroke-linecap': 'round', opacity: .9 }, title);
      FF.el('path', { d: 'M640 462 L650 475 L640 488 L630 475 Z', fill: '#ffe16a', stroke: '#fff8de', 'stroke-width': 2 }, title);
      const reduce = reducedMotion();
      this.tween(reduce ? .15 : .65, k => {
        title.setAttribute('opacity', k);
        title.setAttribute('transform', `translate(640 360) scale(${reduce ? 1 : .9+.1*k}) translate(-640 -360)`);
      }, FF.ease.out);
      Promise.all([this.wait(2100), FF.say(GAME_LINES[game], { country: country.name }, { noBubble: true })])
        .then(() => { if (this.alive) this.args.done(); });
    }
  };

  /* ================= choose the right flag ================= */
  S.Reveal = class extends FF.Scene3D {
    start() {
      const country = this.country = this.args.country;
      FF.ui.showTop(true);
      FF.audio.music('calm');
      const w = this.setWorld(FF.frontWorld({ focus: true }));
      FF.pip.show(110, 696, 1.25);
      FF.pip.spot = { x: 196, y: 493, w: 370, tail: 'left' };
      this.questionCard(country);
      // the empty wooden box in the middle (like before): the right flag goes in here
      const boxC = this.boxC = w.atZ(650, 390, 0.3);
      const fd = FF.flags.data(country.flag);
      const BH = 2.0, BW = Math.min(BH * fd.w / fd.h, 3.2);
      const bh = BW * fd.h / fd.w;
      this.boxW = BW; this.boxH = bh;
      const box = this.box = F3.group(w.scene, boxC.x, boxC.y, boxC.z);
      const t = 0.2, frameW=BW+2*t, frameH=bh+2*t;
      const frameMat=F3.ownMat(new T.MeshBasicMaterial({map:FF.pngArt.texture(FF.pngArt.roles.primary,1024,Math.round(1024*frameH/frameW),true,1024*t/frameW),transparent:true,alphaTest:.05,toneMapped:false}));
      F3.mesh(new T.PlaneGeometry(frameW,frameH),frameMat,0,0,.02,1,1,1,box);
      F3.B(box, BW, bh, 0.06, F3.toy('#fff8e8', { rough: 0.8 }), 0, 0, -0.12).receiveShadow = true;
      // the glowing "?" flag waits in the empty box
      const qh = bh * 0.86, qw = Math.min(BW * 0.92, qh * F3.mapkit.MYSTERY_ASPECT);
      const qm = new T.Mesh(new T.PlaneGeometry(qw, qw / F3.mapkit.MYSTERY_ASPECT), F3.ownMat(new T.MeshBasicMaterial({ map: F3.mapkit.mysteryTex(), transparent: true, depthWrite: false })));
      qm.position.set(0, 0, 0.1); box.add(qm);
      this.qm = qm;
      w.onUpdate((dt, tt) => { if (qm.visible) qm.scale.setScalar(1 + Math.sin(tt * 2.2) * 0.04); });
      // The three flags from this trip, in a random order.
      const choices = FF.shuffle(this.args.countries.map(choice => choice.flag));
      const rows = [215, 395, 575];
      this.cards = choices.map((id, i) => {
        const home = w.atZ(1045, rows[i], 0.8);
        const g = new T.Group();
        const f = F3.flags.add(w, g, id, 1.05, { pole: false, amp: 0.05, maxW: 2.0 });
        f.group.position.set(-f.W / 2, f.H / 2, 0);
        g.position.copy(home);
        w.scene.add(g);
        const C = { id, g, f, home, right: id === country.flag };
        g.traverse(o => { if (o.isMesh) o.userData.card = C; });
        return C;
      });
      // drag a flag into the box — or just tap it
      let D = null;
      this.input({
        down: p => {
          if (this.done) return false;
          const hit = w.pick(p.x, p.y, this.cards.filter(c => !c.moving).map(c => c.g));
          if (!hit) return false;
          const C = hit.object.userData.card;
          FF.audio.sfx('pick');
          const qq = w.atZ(p.x, p.y, 1.2);
          D = { C, sx: p.x, sy: p.y, moved: false, off: new T.Vector3(C.g.position.x - qq.x, C.g.position.y - qq.y, 0).multiplyScalar(0.5) };
          this.tween(0.15, k => C.g.scale.setScalar(1 + k * 0.12));
          return true;
        },
        move: p => {
          if (!D) return;
          if (Math.hypot(p.x - D.sx, p.y - D.sy) > 10) D.moved = true;
          if (!D.moved) return;
          const qq = w.atZ(p.x, p.y, 1.2);
          D.C.g.position.set(qq.x + D.off.x, qq.y + D.off.y, 1.2);
        },
        up: (p, e) => {
          if (!D) return;
          const { C, moved } = D; D = null;
          if (e.type === 'pointercancel') { this.bounce(C); return; }
          if (!moved) { if (C.right) this.correct(C); else this.bounce(C); return; }   // a tap
          const a = w.toStage(C.g.position), b = w.toStage(this.boxC);
          if (C.right && Math.hypot(a.x - b.x, a.y - b.y) < 170) this.correct(C);
          else this.bounce(C);
        }
      });
      FF.say('revealAsk', FF.ctxFor(country), { hold: 800 });
    }
    questionCard(country) {
      const c = FF.geo.countries[country.id];
      const card = H.panel(this.layer.top, 82, 159, 330, 245, { stroke: '#5a3214', sw: 5, r: 24 });
      H.text(card, country.name, 165, 48, 34, { fill: '#ffdb6b', stroke: '#5a3214' });
      const scale = Math.min(170 / c.bbox.w, 151 / c.bbox.h);
      const shape = FF.el('g', { transform: `translate(${165 - c.cx * scale} ${143 - c.cy * scale}) scale(${scale})` }, card);
      FF.el('path', { d: c.d, fill: F3.mapkit.COL[country.id] || '#ffb21f', stroke: '#5a3214', 'stroke-width': 3 / scale, 'stroke-linejoin': 'round' }, shape);
    }
    /* not this one (or not in the box): it just bounces gently back home — no red, no words */
    bounce(C) {
      FF.audio.sfx('boing');
      C.moving = true;
      const p0 = C.g.position.clone(), s0 = C.g.scale.x, home = C.home;
      this.tween(0.55, k => {
        C.g.position.lerpVectors(p0, home, k);
        C.g.position.x -= Math.sin(k * Math.PI) * 0.3; C.g.position.y += Math.sin(k * Math.PI) * 0.25;
        C.g.scale.setScalar(FF.lerp(s0, 1, k));
        C.g.rotation.z = Math.sin(k * Math.PI * 3) * 0.08 * (1 - k);
      }, FF.ease.out).then(() => { C.g.position.copy(home); C.g.rotation.z = 0; C.moving = false; });
    }
    async correct(C) {
      if (this.done) return;
      this.done = true;
      C.moving = true;
      this.qm.visible = false;
      const inBox = this.boxC.clone().setZ(this.boxC.z + 0.13);
      const scale = Math.min(this.boxW / C.f.W, this.boxH / C.f.H) * 0.94;
      const from = C.g.position.clone();
      const startScale = C.g.scale.x;
      await this.tween(0.45, k => {
        C.g.position.lerpVectors(from, inBox, k);
        C.g.scale.setScalar(FF.lerp(startScale, scale, k));
      }, FF.ease.out);
      FF.audio.sfx('clunk');
      FF.audio.sfx('cheer');
      this.cards.filter(card => card !== C).forEach(card => {
        this.tween(0.42, k => card.g.scale.setScalar(Math.max(0.001, 1 - k)));
      });
      F3.burst(this.w, inBox, ['#ffe14d', '#ff4d6d', '#3d9bff', '#3fcf5a'], 30, 3.4);
      this.banner('WELL DONE!', 610, 68);
      FF.pip.cheer();
      await Promise.all([this.wait(1300), FF.say('revealYes', FF.ctxFor(this.country), { hold: 650 })]);
      if (this.alive) this.args.done();
    }
    banner(text, y, size) {
      const g = FF.el('g', { class: 'no-hit' }, this.layer.top);
      const inner = FF.el('g', {}, g);
      H.title(inner, text, 0, 0, size || 100, { seed: 5 });
      g.setAttribute('transform', `translate(880 ${y})`);
      this.tween(0.5, k => inner.setAttribute('transform', `scale(${(0.2 + 0.8 * k).toFixed(3)})`), FF.ease.backBig);
    }
  };
  S.Finish = class extends FF.Scene3D {
    start() {
      const world = this.setWorld(FF.frontWorld({ focus: true }));
      FF.audio.music('festival');
      H.title(this.layer.top, 'Three flags restored!', 640, 146, 72, { seed: 8 });
      const countries = this.args.countries;
      countries.forEach((country, i) => {
        const x = 350 + i * 290;
        const flag = F3.flags.add(world, null, country.flag, 1.34, { poleLen: 2.68, amp: 0.09, maxW: 2.13 });
        flag.group.position.copy(world.atZ(x - 94, 524, 0.3));
        H.text(this.layer.top, country.name, x, 560, 28, { stroke: '#573620' });
      });
      FF.pip.show(160, 646, 1.2);
      FF.pip.cheer();
      FF.say('storyEnd', {}, { noBubble: true });
      F3.confetti(world, new T.Vector3(0, 5, 0), 14, 4, 120);
      this.button(515, 'Home', 'home', () => FF.app.home());
      this.button(774, 'Play again', 'again', () => FF.app.again());
    }
    button(x, label, icon, action) {
      const button = H.button(this.layer.top, x, 642, 220, 66, { color: '#30a473', label, icon, size: 29 });
      button.setAttribute('role', 'button');
      button.setAttribute('tabindex', '0');
      button.setAttribute('aria-label', label);
      FF.onTap(button, action, this);
      this.listen(button, 'keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        action();
      });
    }
  };
})(window.FF);

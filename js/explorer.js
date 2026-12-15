/* The supplied Sparky Spine rig: one skeleton, continuous painted meshes and
   authored clips. Keep its fixed camera; crop the view at the waist in the HUD. */
(function (FF) {
  'use strict';
  const PACK = 'animation/sparky-animations%203/';
  const CLIPS = {
    idle: '0Final/Idle/Idle_EB', lookaround: '0Final/Idle/Lookaround_Wow',
    talk: '0Final/Vocal/What a fantastic flavor', happy: '0Final/Appreciation/Thumbs_Up_2',
    wave: '0Final/Appreciation/Thumbs_Up_2', hop: '0Final/N_Front_Run',
    push: 'Sequence/4/Water_Splash'
  };
  const CAMERA = { width: 432, height: 540, top: 471.5, waist: 110 };
  class Explorer {
    static prepare() {
      if (!this.loading) this.loading = (async () => {
        Explorer.progress = .05;
        const resource=path=>new URL(FF.asset(decodeURI(PACK)+path),document.baseURI);
        // Download independent rig resources together, instead of waiting for the
        // runtime -> skeleton -> profile chain to discover each one in turn.
        const final='runtime/character-upgrade/12-sparky-final/';
        const meshReady=FF.assets.packedModel(resource(final+'mesh-model-packed.bin'));
        meshReady.catch(()=>{});
        const artReady=Promise.all(['Sparky_Painted-f592a4b974.png','Native_Props.png','SleeveFeather.png',
          'Shirt-Redraw-v2.png','Measured-UpperArm-v1.png','Forearm-v1.png','Unified-Shirt-v2.png',
          'Shorts-Redraw-v3.png','Reference-Iris-v1.png','Glove-Gloss-v1.png'].map(name=>FF.assets.image(decodeURI(PACK)+final+name)));
        artReady.catch(()=>{});
        if (!window.spine) await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = resource('runtime/vendor/spine-webgl.min.js');
          script.onload = resolve; script.onerror = () => reject(Error('Cannot load character runtime'));
          document.head.append(script);
        });
        const [{ FullCharacterPlayer }, { installPaintedProfile }] = await Promise.all([
          import(resource('runtime/character-upgrade/12-sparky-final/player.js?fast-start=1')),
          import(resource('runtime/character-upgrade/12-sparky-final/motion-fit-painted.js?fast-start=1'))
        ]);
        Explorer.progress = .2;
        const player = await FullCharacterPlayer.load(resource('runtime/character-upgrade/06-lucas-construction/manifest.json?fast-start=1'));
        Explorer.progress = .45;
        await Promise.all([meshReady,artReady]);
        const profile = await installPaintedProfile(player, () => ({}));
        const camera = player.instance.renderer.camera;
        camera.viewportWidth = CAMERA.width; camera.viewportHeight = CAMERA.height; camera.update();
        Explorer.progress = .95;
        player.profile = profile;
        // A bust view: exclude lower-body slots even when an action lifts them
        // across the waist crop. Meshes and the fixed character camera stay intact.
        player.referenceAdapter = v => {
          // The recording controls the painted face as well as the native rig.
          // Do not let a vocal clip choose a second, unrelated mouth timeline.
          const speech = v.speechSource?.();
          const rendered = profile.sample(v, { speaking: v.speaking, shape: speech?.shape });
          v.renderedSpeech = { ...speech, mouths: rendered.slots.filter(slot =>
            slot.data.name.startsWith('Mouth_') && slot.getAttachment()).map(slot => slot.data.name) };
          rendered.drawOrder = rendered.drawOrder.filter(slot => !/^(Shorts$|Sock_|Leg_|Foot_)/.test(slot.data.name));
          return rendered;
        };
        player.setPaused(true);
        Explorer.player = player;
        return player;
      })();
      return this.loading;
    }

    constructor(parent) {
      const cropHeight = CAMERA.top - CAMERA.waist;
      this.root = FF.el('g', { class: 'no-hit', 'aria-hidden': 'true', display: 'none' }, parent);
      this.crop = FF.el('foreignObject', { x: -CAMERA.width / 2, y: -cropHeight,
        width: CAMERA.width, height: cropHeight, overflow: 'hidden' }, this.root);
      const host = document.createElementNS('http://www.w3.org/1999/xhtml', 'div');
      host.style.cssText = `width:${CAMERA.width}px;height:${cropHeight}px;overflow:hidden;pointer-events:none`;
      this.canvas = document.createElementNS('http://www.w3.org/1999/xhtml', 'canvas');
      this.canvas.style.cssText = `display:block;width:${CAMERA.width}px;height:${CAMERA.height}px`;
      host.append(this.canvas); this.crop.append(host);
      this.x = this.y = this.t = 0; this.scale = 1; this.visible = false;
      this.reset();
      this.ready = Explorer.prepare().then(player => {
        this.player = player;
        this.view = player.add(this.canvas, CLIPS.idle, { loop: true });
        this.native = [...player.views].find(v => v.canvas === this.canvas);
        this.view.setPoseModifier((skeleton, frame) => this.pose(skeleton, frame));
        this.view.setSpeechSource(() => this.speechFrame());
        this.view.setVisible(this.visible);
        player.setPaused(!this.visible);
        Explorer.progress = 1;
      });
    }
    place(x, y, height) { this.x = x; this.y = y; this.scale = height / 293; this.layout(); }
    layout() {
      const hop = this.action?.name === 'hop' ? Math.sin(Math.min(1, this.action.t / .7) * Math.PI) * 12 : 0;
      const questionTilt = this.questionAct ? Math.sin(Math.min(this.speech || 0, .8)/.8*Math.PI)*2.5 : 0;
      const rotation = -this.lean * 18 - this.brace * 1.5 + questionTilt;
      this.root.setAttribute('transform', `translate(${this.x.toFixed(2)} ${(this.y-hop).toFixed(2)}) rotate(${rotation.toFixed(2)}) scale(${this.scale.toFixed(4)})`);
    }
    setVisible(value) {
      this.visible = value; this.root.setAttribute('display', value ? 'inline' : 'none');
      this.view?.setVisible(value); this.player?.setPaused(!value);
      if (!value) this.view?.setSpeech(false);
    }
    reset() {
      this.lookX = this.lookY = this.lean = this.brace = this.entry = this.reach = this.wrist = 0;
      this.talking = false; this.speechClock = null; this.questionAct = false; this.target = null; this.action = null;
      this.playClip('idle', true);
    }
    look(x, y = 0) { this.lookX = x; this.lookY = y; }
    gesture(target, weight, wrist = 0) { this.target = target; this.reach = weight; this.wrist = wrist; }
    playClip(name, loop = false) {
      if (!this.view) return;
      this.action = null;
      this.view.setAnimation(CLIPS[name] || name, { loop, mixSeconds: .22 });
      this.clip = name;
    }
    play(name) {
      this.playClip(name, false);
      this.action = { name, t: 0, duration: name === 'lookaround' ? 3.267 : name === 'push' ? 1.25 : 1 };
    }
    speak(line, clock = null) { this.line = line; this.speechClock = clock; this.speech = 0; this.talking = true; this.playClip('talk'); }
    speechFrame() {
      if (!this.talking) return { shape: 'X' };
      if (this.speechClock) return this.speechClock.frame();
      return { shape: ['A','E','B','X','D','F'][Math.floor(this.speech * 11) % 6] };
    }
    poke() { FF.audio.sfx('yes'); this.play('wave'); }
    tip() { this.play('happy'); }
    pose(skeleton) {
      // Let the authored look-around perform its entire head and eye movement.
      // Other clips follow the globe with the native eye controls.
      if (this.clip !== 'lookaround') for (const name of ['Eyeball_L', 'Eyeball_R']) {
        const eye = skeleton.findBone(name);
        if (!eye) continue;
        const point = eye.parent.worldToLocal(new spine.Vector2(eye.worldX + this.lookX * 12, eye.worldY - this.lookY * 10));
        eye.x = point.x; eye.y = point.y;
      }
      if (this.questionAct && this.talking) {
        const lift = this.speech < .6 ? Math.sin(Math.min(this.speech/.3, 1)*Math.PI/2)*16 : 5;
        for (const name of ['Eyebrow_L', 'Eyebrow_R']) {
          const brow = skeleton.findBone(name);
          if (!brow) continue;
          const point = brow.parent.worldToLocal(new spine.Vector2(brow.worldX, brow.worldY + lift));
          brow.x = point.x; brow.y = point.y;
        }
      }
      skeleton.updateWorldTransform(spine.Physics.none);
      if (this.reach > .001 && this.target) this.reachGlobe(skeleton);
    }
    reachGlobe(skeleton) {
      const fit = this.player.profile.base.fitted;
      let frame = fit.armFrame(skeleton, 'R');
      const hand = frame.hand, elbow = hand.parent, shoulder = frame.root;
      // Convert the stage contact into the fixed painted camera's coordinates.
      const matrix = this.root.transform.baseVal.consolidate().matrix.inverse();
      const local = new DOMPoint(this.target.x, this.target.y).matrixTransform(matrix);
      const painted = { x: local.x, y: CAMERA.waist - local.y };
      // The mesh hand centre sits a little beyond the wrist landmark.
      const goal = { x: painted.x - 9, y: painted.y - 9 };
      const [a, b] = frame.m, determinant = a * a + b * b;
      const dx = goal.x - frame.goal[0], dy = goal.y - frame.goal[1];
      const tx = shoulder.worldX + (a * dx + b * dy) / determinant;
      const ty = shoulder.worldY + (-b * dx + a * dy) / determinant;
      const x = FF.lerp(hand.worldX, tx, this.reach);
      const y = FF.lerp(hand.worldY, ty, this.reach);
      // Preserve limb lengths: solve rotations along the supplied native chain.
      // Only the involved arm constraints are muted while the globe owns it.
      for (const constraint of skeleton.ikConstraints) {
        if (constraint.bones.some(bone => bone === shoulder || bone === elbow)) constraint.mix = 0;
      }
      const wrap = value => Math.atan2(Math.sin(value), Math.cos(value));
      for (let pass = 0; pass < 12; pass++) {
        for (const joint of [elbow, shoulder]) {
          const origin = { x: joint.worldX, y: joint.worldY };
          const toLocal = point => joint.parent.worldToLocal(new spine.Vector2(point.x, point.y));
          const o = toLocal(origin), end = toLocal({ x: hand.worldX, y: hand.worldY }), target = toLocal({ x, y });
          const delta = wrap(Math.atan2(target.y-o.y, target.x-o.x) - Math.atan2(end.y-o.y, end.x-o.x));
          joint.rotation += delta * 180 / Math.PI;
          skeleton.updateWorldTransform(spine.Physics.none);
        }
      }
      hand.rotation += this.wrist * 16 * this.reach;
      skeleton.updateWorldTransform(spine.Physics.none);
      frame = fit.armFrame(skeleton, 'R');
      this.contactError = Math.hypot(frame.wrist[0] - goal.x, frame.wrist[1] - goal.y) * this.scale;
    }
    update(dt) {
      this.t += dt;
      if (this.talking) this.speech = this.speechClock ? Math.max(0,this.speechClock.getTime()) : this.speech+dt;
      this.view?.setSpeech(this.talking);
      if (!this.talking && this.wasTalking && this.clip === 'talk') this.playClip('idle', true);
      this.wasTalking = this.talking;
      if (this.action) {
        this.action.t += dt;
        if (this.action.t >= this.action.duration) { this.action = null; this.playClip('idle', true); }
      }
      this.layout();
    }
  }
  Explorer.progress = 0;
  FF.Explorer = Explorer;
})(window.FF);

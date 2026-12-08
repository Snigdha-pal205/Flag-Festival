/* Sort ten shuffled flags into the three countries' matching boards. */
(function (FF) {
  'use strict';
  const H = FF.hud;
  const TOTAL = 10;
  class SortFlags extends FF.games.GameBase {
    static distribution() {
      const choices = [];
      for (let a = 2; a <= 6; a++) for (let b = 2; b <= 6; b++) {
        const c = TOTAL - a - b;
        if (c >= 2 && c <= 6) choices.push([a, b, c]);
      }
      return FF.pick(choices).slice();
    }
    start() {
      FF.story.progress.hide();
      this.setWorld(FF.frontWorld({ focus: true }));
      FF.ui.showTop(true);
      FF.pip.show(65, 704, .78);
      this.countries = this.args.countries;
      this.counts = SortFlags.distribution();
      this.sorted = 0;
      this.tiles = [];
      H.title(this.layer.top, 'Sort', 640, 126, 44, { seed: 9 });
      this.board(this.layer.top, 104, 220, 740, 420, 'sort-mat');
      this.counter = FF.el('text', { x: 474, y: 680, 'text-anchor': 'middle',
        class: 'body-font', 'font-size': 25, fill: '#ffffff', stroke: '#354c51',
        'stroke-width': 4, 'paint-order': 'stroke' }, this.layer.top);
      this.targets = this.countries.map((country, i) => {
        const target = { country, x: 882, y: 190 + i * 169, w: 330, h: 150, tiles: [] };
        const g = this.board(this.layer.top, target.x, target.y, target.w, target.h, 'sort-tray');
        g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', 'Place selected flag on '+country.name+' board');
        // Keep the matching flag separate from the six-flag collection well.
        const fd=FF.flags.data(country.flag), referenceScale=Math.min(78/fd.w,70/fd.h);
        const reference=FF.flags.use(g,country.flag,60-fd.w*referenceScale/2,
          62-fd.h*referenceScale/2,fd.w*referenceScale,fd.h*referenceScale);
        reference.g.setAttribute('data-reference-flag',country.id);
        target.label = FF.el('text', { x: 60, y: 119, 'text-anchor': 'middle',
          class: 'body-font', 'font-size': 17, 'font-weight': 600, fill: '#63507e' }, g);
        target.total = this.counts[i]; target.label.textContent = '0 / '+target.total;
        // A quiet printed name lies under the flags in the collection well.
        const watermark=FF.el('text',{x:215,y:80,'text-anchor':'middle',
          class:'body-font','font-size':Math.min(30,170/Math.max(1,country.name.length)*1.65),
          'font-weight':600,fill:'#695487',opacity:.23,'pointer-events':'none',
          'data-sort-country-name':country.id},g);
        watermark.textContent=country.name;
        target.ring = FF.el('rect', { x: 9, y: 7, width: target.w - 18,
          height: target.h - 14, rx: 24, fill: 'none', stroke: '#ffe383',
          'stroke-width': 4, opacity: 0, 'pointer-events': 'none' }, g);
        FF.onTap(g, () => { if (this.selected) this.drop(this.selected, target); }, this);
        this.listen(g, 'keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault(); if (this.selected) this.drop(this.selected, target);
          }
        });
        return target;
      });
      this.tileLayer = FF.el('g', {}, this.layer.top);
      const pile = FF.shuffle(this.countries.flatMap((country, i) =>
        Array.from({ length: this.counts[i] }, () => country)));
      pile.forEach((country, i) => this.addTile(country, i));
      this.updateCounter();
      if (this.args.preview) {
        const replay = FF.pngArt.button(this.layer.top,'replay',790,680,40,'Shuffle flags');
        FF.onTap(replay, () => FF.app.previewSort(), this);
      }
    }
    board(parent, x, y, w, h, asset) {
      const g=FF.el('g',{transform:`translate(${x} ${y})`,class:'sort-gloss-board'},parent);
      FF.pngArt.image(g,asset,0,0,w,h);
      FF.el('rect',{width:w,height:h,rx:28,fill:'transparent'},g);
      if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        g.setAttribute('opacity',0);
        this.tween(.5,k=>g.setAttribute('opacity',k));
      }
      return g;
    }
    addTile(country, i) {
      const tile = { country, x: 194 + (i % 5) * 140 + FF.rand(-3, 3),
        y: 337 + Math.floor(i / 5) * 180 + FF.rand(-4, 4), scale: 1,
        angle: FF.rand(-6, 6), placed: false, busy: false };
      tile.home = { x: tile.x, y: tile.y, angle: tile.angle };
      tile.g = FF.el('g', { role: 'button', tabindex: 0, 'aria-label': country.name+' flag. Select, then choose its board.', class: 'tappable' }, this.tileLayer);
      tile.face=FF.el('rect',{x:-58,y:-47,width:116,height:94,rx:14,fill:'transparent',stroke:'transparent','stroke-width':3},tile.g);
      const fd = FF.flags.data(country.flag), s = Math.min(110 / fd.w, 80 / fd.h);
      FF.flags.use(tile.g, country.flag, -fd.w*s/2, -fd.h*s/2, fd.w*s, fd.h*s);
      this.place(tile);
      this.tiles.push(tile);
      this.onCleanup(FF.drag.make(tile.g, {
        enabled: () => this.alive && !tile.placed && !tile.busy && !this.finished,
        start: p => {
          this.select(tile); tile.off = { x: tile.x-p.x, y: tile.y-p.y };
          tile.scale = 1.08; tile.angle = 0; this.place(tile); FF.audio.sfx('pick');
        },
        move: p => {
          tile.x = p.x + tile.off.x; tile.y = p.y + tile.off.y; this.place(tile);
          this.highlight(this.targetAt(p));
        },
        end: (p, state, cancelled) => {
          this.highlight(null);
          if (cancelled) { this.returnHome(tile); return; }
          if (!state.moved) { tile.scale = 1; this.place(tile); return; }
          this.drop(tile, this.targetAt(p));
        }
      }));
      this.listen(tile.g, 'keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && !tile.placed && !tile.busy) {
          e.preventDefault(); this.select(tile);
        }
      });
    }
    place(t) { t.g.setAttribute('transform', `translate(${t.x} ${t.y}) rotate(${t.angle}) scale(${t.scale})`); }
    select(tile) {
      if (this.selected && this.selected !== tile) this.selected.face.setAttribute('stroke', 'transparent');
      this.selected = tile; tile.face.setAttribute('stroke', '#2b95c4');
      this.tileLayer.append(tile.g);
    }
    targetAt(p) { return this.targets.find(b => p.x >= b.x && p.x <= b.x+b.w && p.y >= b.y && p.y <= b.y+b.h); }
    highlight(target) { this.targets.forEach(b => b.ring.setAttribute('opacity', b === target ? 1 : 0)); }
    targetSlot(target, index) {
      // Flags occupy the right-hand well; the left reference column stays clear.
      const columns = Math.min(3, target.total), rows = Math.ceil(target.total / columns);
      const left=114, top=24, cellW=(target.w-left-22)/columns, cellH=(target.h-top-24)/rows;
      const scale=Math.min(.79,(cellW-10)/116,(cellH-10)/94);
      return { x:target.x+left+(index%columns+.5)*cellW,
        y:target.y+top+(Math.floor(index/columns)+.5)*cellH,scale };
    }
    async returnHome(tile) {
      tile.busy = true;
      const from = { x: tile.x, y: tile.y, scale: tile.scale, angle: tile.angle };
      await this.tween(.28, k => {
        tile.x = FF.lerp(from.x, tile.home.x, k); tile.y = FF.lerp(from.y, tile.home.y, k);
        tile.scale = FF.lerp(from.scale, 1, k); tile.angle = FF.lerp(from.angle, tile.home.angle, k); this.place(tile);
      }, FF.ease.out);
      tile.busy = false;
    }
    async drop(tile, target) {
      if (tile.busy || tile.placed || this.finished) return;
      this.selected = null; tile.face.setAttribute('stroke', 'transparent');
      if (!target || target.country.id !== tile.country.id) {
        this.reaction({x:tile.x,y:tile.y},'retry',true);
        FF.audio.sfx('boing'); this.returnHome(tile); return;
      }
      tile.busy = true; tile.placed = true;
      tile.g.setAttribute('tabindex', '-1'); tile.g.setAttribute('aria-label', tile.country.name+' flag sorted');
      const slot = target.tiles.length; target.tiles.push(tile);
      const { x, y, scale } = this.targetSlot(target, slot);
      const from = { x: tile.x, y: tile.y, scale: tile.scale, angle: tile.angle };
      await this.tween(.32, k => {
        tile.x = FF.lerp(from.x, x, k); tile.y = FF.lerp(from.y, y, k);
        tile.scale = FF.lerp(from.scale, scale, k); tile.angle = FF.lerp(from.angle, 0, k); this.place(tile);
      }, FF.ease.out);
      if (!this.alive) return;
      tile.busy = false; this.sorted++;
      target.label.textContent = target.tiles.length+' / '+target.total;
      FF.audio.sfx('clunk'); this.updateCounter();
      this.reaction({x,y},'snap',true);
      if (this.sorted === TOTAL) {
        this.counter.textContent = '✓';
        FF.audio.sfx('cheer'); FF.pip.char.play('happy');
        this.finish(this.args.preview ? 0 : 1800);
      }
    }
    updateCounter() { this.counter.textContent = this.sorted+' / '+TOTAL; }
  }
  FF.games.sort = SortFlags;
})(window.FF);

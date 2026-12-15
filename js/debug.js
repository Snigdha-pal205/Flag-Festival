/* Developer playtesting controls. Local by default; opt in elsewhere with ?debug=1. */
(function (FF) {
  'use strict';
  const D = FF.debug = {};
  const activities = [
    ['sort', 'Flag sorting'], ['map3', 'Three-country map'],
    ['jigsaw', 'Jigsaw'], ['build', 'Build the flag'], ['catch', 'Catch the flag'],
    ['paint', 'Paint the flag'], ['reveal', 'Identify / drag the flag'],
    ['opening', 'Sparky opening + globe'], ['step', 'Activity introduction'],
    ['finish', 'Three-flags celebration'], ['title', 'Loading screen'],
    ['session', 'Full story with these countries']
  ];
  function el(tag, attrs, parent) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => key === 'text' ? node.textContent = value : node.setAttribute(key, value));
    parent?.append(node); return node;
  }
  D.init = function () {
    const query = new URLSearchParams(location.search);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && query.get('debug') !== '1') return;
    this.root = el('div', { id: 'ff-debug' }, document.body);
    this.toggle = el('button', { type: 'button', class: 'debug-toggle', text: '⚙ Debug',
      'aria-expanded': 'false', 'aria-controls': 'ff-debug-panel' }, this.root);
    this.panel = el('section', { id: 'ff-debug-panel', hidden: '', 'aria-label': 'Game debug menu' }, this.root);
    const heading = el('div', { class: 'debug-heading' }, this.panel);
    el('h2', { text: 'Playtest menu' }, heading);
    const close = el('button', { type: 'button', text: '×', 'aria-label': 'Close debug menu' }, heading);
    el('p', { text: 'Jump to any current scene. Choose any of 195 countries across all six populated continents.' }, this.panel);
    this.form = el('form', {}, this.panel);
    this.region = this.select('Map region', 'debug-region', Object.entries(FF.world.regions).map(([id,r])=>[id,r.name]));
    this.scene = this.select('Scene or activity', 'debug-scene', activities);
    const group = el('fieldset', {}, this.form);
    el('legend', { text: 'Three countries · first is the active flag' }, group);
    this.countries = [0, 1, 2].map(i => this.select('Country '+(i+1), 'debug-country-'+i, [], group));
    this.countries.forEach(select => select.addEventListener('change', () => {
      const duplicate = this.countries.find(other => other !== select && other.value === select.value);
      if (duplicate) duplicate.value = select.dataset.previous;
      this.countries.forEach(other => { other.dataset.previous = other.value; });
    }));
    this.level = this.select('Difficulty', 'debug-level', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']]);
    this.introGame = this.select('Introduction for', 'debug-intro-game', activities.filter(([key]) => ['jigsaw','build','catch','paint'].includes(key)));
    const skipLabel = el('label', { class: 'debug-check' }, this.form);
    this.skip = el('input', { type: 'checkbox', id: 'debug-skip', checked: '' }, skipLabel);
    el('span', { text: 'Skip cloud introduction in jigsaw / painting' }, skipLabel);
    const musicLabel = el('label', { class: 'debug-check' }, this.form);
    this.music = el('input', { type: 'checkbox', checked: '' }, musicLabel);
    el('span', { text: 'Music' }, musicLabel);
    this.music.checked = FF.audio.isMusicOn();
    this.music.addEventListener('change', () => FF.audio.setMusicOn(this.music.checked));
    const actions = el('div', { class: 'debug-actions' }, this.form);
    this.play = el('button', { type: 'submit', class: 'debug-primary', text: 'Play selected' }, actions);
    this.restart = el('button', { type: 'button', text: 'Restart test', disabled: '' }, actions);
    this.status = el('p', { class: 'debug-status', role: 'status', 'aria-live': 'polite', text: 'F2 opens or closes this menu.' }, this.panel);
    el('p', { class: 'debug-note', text: 'Tests use a temporary profile. Your saved game progress stays separate.' }, this.panel);
    this.toggle.addEventListener('click', () => this.open(this.panel.hidden));
    close.addEventListener('click', () => this.open(false));
    document.addEventListener('keydown', event => {
      if (event.key === 'F2') { event.preventDefault(); this.open(this.panel.hidden); }
      if (event.key === 'Escape' && !this.panel.hidden) this.open(false);
    });
    this.region.addEventListener('change', () => this.fillCountries());
    this.scene.addEventListener('change', () => this.updateControls());
    this.form.addEventListener('submit', event => { event.preventDefault(); this.launch(); });
    this.restart.addEventListener('click', () => this.last && this.launch(this.last));
    this.fillCountries(); this.updateControls();
    if (query.get('debug') === '1') this.open(true);
  };
  D.select = function (label, id, options, parent) {
    const wrap = el('label', { class: 'debug-field', for: id }, parent || this.form);
    el('span', { text: label }, wrap);
    const select = el('select', { id }, wrap);
    options.forEach(([value, text]) => el('option', { value, text }, select));
    return select;
  };
  D.open = function (value) {
    this.panel.hidden = !value;
    this.toggle.setAttribute('aria-expanded', String(value));
    if (value) { this.music.checked = FF.audio.isMusicOn(); this.region.focus(); }
    else this.toggle.focus();
  };
  D.fillCountries = function () {
    const list=FF.world.countrySets[this.region.value];
    this.countries.forEach((select, i) => {
      select.replaceChildren();
      list.forEach(country => el('option', { value: country.id, text: country.name }, select));
      select.value = list[i].id;
      select.dataset.previous = select.value;
    });
  };
  D.updateControls = function () {
    const key = this.scene.value;
    this.skip.parentNode.hidden = !['jigsaw','paint'].includes(key);
    this.introGame.parentNode.hidden = key !== 'step';
    this.level.parentNode.hidden = !['map3','jigsaw','build','catch','paint','session'].includes(key);
  };
  D.launch = async function (previous) {
    const config = previous || { region: this.region.value, scene: this.scene.value,
      countryIds: this.countries.map(select => select.value), level: this.level.value,
      skip: this.skip.checked, introGame: this.introGame.value };
    if (new Set(config.countryIds).size !== 3) { this.status.textContent = 'Choose three different countries.'; return; }
    this.play.disabled = true; this.status.textContent = 'Preparing test…';
    const app = FF.app, token = ++app.token;
    app.surprise.stop(); FF.audio.stopVoice(); FF.audio.stopMusic();
    // Cancel the outgoing act immediately; it must not advance while assets load.
    const preparing = new FF.Scene3D();
    preparing.start = function () { this.setWorld(FF.frontWorld({ focus: true })); };
    FF.story.progress.hide(); FF.ui.showTop(false); FF.pip.hide();
    app.go(preparing, false);
    try {
      await FF.audio.unlock();
      await FF.world.ready;
      FF.useRegion(config.region);
      FF.world.prepare(config.region,config.countryIds);
      await Promise.all([FF.pip.char.ready, FF.entrance.load(), FF.pngArt.load(), FF.assets.common(), FF.assets.gameplay(), FF.assets.round(config.countryIds.map(id=>FF.world.byId[id]))]);
      if (token !== app.token) return;
      FF.useRegion(config.region);
      const countries = config.countryIds.map(id => FF.C.countries.find(c => c.id === id));
      if (countries.some(c => !c)) throw Error('Country is unavailable in this region.');
      app.profile = { id: 'debug', flags: {}, plays: {}, announced: {}, recent: [] };
      FF.story.progress.hide(); FF.ui.showTop(true);
      FF.ui.buntingG.innerHTML = ''; FF.ui.slotPos = [];
      const done = () => { if (token === app.token) this.status.textContent = 'Test complete. Use Restart test to play it again.'; };
      const args = { country: countries[0], countries, region: config.region, level: config.level,
        learned: countries.map(c => c.id), done };
      let scene;
      if (config.scene === 'session') {
        this.last = config; this.restart.disabled = false; this.open(false);
        app.runSession(config); this.status.textContent = 'Full story running with the selected region and countries.';
        return;
      }
      if (config.scene === 'title') scene = new FF.scenes.Title(args);
      else if (config.scene === 'opening') scene = new FF.story.Opening(args);
      else if (config.scene === 'reveal') scene = new FF.story.Reveal(args);
      else if (config.scene === 'finish') scene = new FF.story.Finish(args);
      else if (config.scene === 'step') scene = new FF.story.StepIntro({ ...args, game: config.introGame });
      else scene = new FF.games[config.scene](args);
      if (config.skip && config.scene === 'paint') scene.showPaintOpening = function () { this.startPainting(); };
      if (config.skip && config.scene === 'jigsaw') scene.openPuzzle = function () {
        this.guides.visible = true;
        this.pieces.forEach(piece => {
          piece.g.visible = true; piece.g.position.copy(piece.home);
          piece.g.scale.setScalar(piece.hs); piece.g.rotation.z = piece.hr;
        });
        this.ready = true; this.hints.stopped = false; this.hints.reset();
      };
      // Keep the preview in its finished state until the tester chooses another scene.
      app.go(scene, false);
      this.last = config; this.restart.disabled = false;
      this.status.textContent = 'Testing '+activities.find(([key]) => key === config.scene)[1]+' · '+countries[0].name;
      this.open(false);
    } catch (error) {
      console.error(error); this.status.textContent = 'Could not start: '+error.message;
    } finally { this.play.disabled = false; }
  };
})(window.FF);

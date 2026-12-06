/* Flag Festival — local profiles and the story session. */
(function (FF) {
  'use strict';
  const KEY = 'flagFestival.v1';
  /* Every game is always available — no locking or unlocking. */
  const GAMES = ['map', 'jigsaw', 'paint', 'catch', 'build'];
  const PLAN_LEN = 8; // + the parade

  const app = FF.app = {};

  /* The globe chooses between the North Africa and South Asia maps. */
  FF.C.africaCountries = FF.C.countries;
  FF.useRegion = function (id) {
    FF.region = id === 'asia' ? 'asia' : 'africa';
    FF.geo = FF.geoSets[FF.region];
    FF.C.countries = FF.region === 'asia' ? FF.C.asiaCountries : FF.C.africaCountries;
  };

  /* ---------- storage (wrapped: private windows may block it) ---------- */
  function blankProfile(id) { return { id, day: 0, lastDate: null, seenIntro: false, flags: {}, plays: {}, announced: {} }; }
  function load() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    s.profiles = s.profiles || {};
    s.settings = Object.assign({ music: true }, s.settings || {});
    delete s.settings.unlockAll;
    ['kite', 'sun', 'drum', 'boat'].forEach(id => { if (!s.profiles[id]) s.profiles[id] = blankProfile(id); });
    return s;
  }
  app.store = load();
  app.save = function () { try { localStorage.setItem(KEY, JSON.stringify(app.store)); } catch (e) { /* storage unavailable */ } };
  app.saveSetting = function (k, v) { app.store.settings[k] = v; app.save(); };
  app.getProfile = id => app.store.profiles[id];
  app.resetAll = function () { Object.keys(app.store.profiles).forEach(id => { app.store.profiles[id] = blankProfile(id); }); app.save(); };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* ---------- scene switching ---------- */
  app.go = function (scene, wipe) {
    const doIt = () => {
      FF.pip.clearBubble(); FF.pip.spot = null; FF.audio.stopVoice();
      if (!(scene instanceof FF.story.Opening)) FF.pip.hide();
      FF.show(scene);
    };   // each screen sets its own bubble spot
    if (wipe === false || !FF.current) doIt();
    else FF.ui.wipe(doIt);
    return scene;
  };
  app.home = function () {
    app.token++;
    app.surprise.stop();
    FF.ui.showTop(false);
    FF.story.progress.hide();
    app.go(new FF.scenes.Title());
  };
  /* no "Who is playing?" page: PLAY goes straight into the game with one saved progress */
  app.toProfiles = function () { app.choose('kite'); };
  app.choose = function (id) { app.profile = app.store.profiles[id]; app.runSession(); };
  app.again = function () { if (app.profile) app.runSession(true); else app.home(); };
  app.token = 0;

  function levelFor(p, flag, game) {
    const n = (p.plays[flag] && p.plays[flag][game]) || 0;
    return ['easy', 'normal', 'hard'][Math.min(2, n)];
  }
  const learnedList = p => FF.C.countries.filter(c => p.flags[c.id] && p.flags[c.id].learned).map(c => c.id);

  /* ---------- the session plan (GDD §3 rules) ----------
     1 a new country starts with Map + Colour · 2 never the same game twice in a row
     3 review at least one older flag in a different game · 4 all five games are always open
     5 end with the parade after about 8 games or 10 minutes · never the same flag 3× in a row
     (Paint the Flag never comes right after Map + Colour of the same flag — that already ends in painting) */
  app.buildPlan = function (p) {
    const unlocked = GAMES;
    const order = FF.C.countries.map(c => c.id);
    const learned = learnedList(p);
    const fresh = order.filter(id => !learned.includes(id)).slice(0, 3);
    const others = unlocked.filter(g => g !== 'map');
    const plan = [];
    const seen = learned.slice();
    const useCount = {}, gameFlag = {}, gameCount = {};
    const mapSlots = { 0: [], 1: [0], 2: [0, 3], 3: [0, 2, 5] }[fresh.length];
    let ni = 0;
    for (let guard = 0; plan.length < PLAN_LEN && guard < 30; guard++) {
      const pos = plan.length;
      const last = plan[pos - 1];
      const noOther = last && last.game !== 'map' && others.filter(g => g !== last.game).length === 0;
      if (ni < fresh.length && (mapSlots.includes(pos) || noOther)) {
        const f = fresh[ni++];
        plan.push({ game: 'map', flag: f, isNew: true });
        seen.push(f); useCount[f] = (useCount[f] || 0) + 1; gameCount.map = (gameCount.map || 0) + 1;
        continue;
      }
      if (!seen.length) break;
      let flag;
      if (last && last.game === 'map') flag = last.flag;
      else {
        const cands = seen.filter(f => !(pos >= 2 && plan[pos - 1].flag === f && plan[pos - 2].flag === f));
        // older flags first (learned before, then met earlier this session), least practised
        cands.sort((a, b) => ((useCount[a] || 0) - (useCount[b] || 0)) || (fresh.indexOf(a) - fresh.indexOf(b)));
        flag = cands[0];
        if (!flag) break;
      }
      let games = others.filter(g => !last || (g !== last.game && !(last.game === 'map' && g === 'paint')));
      if (!games.length) {
        if (plan.length >= 6) break;
        games = unlocked.filter(g => !last || g !== last.game);
      }
      if (!games.length) break;
      games.sort((a, b) => ((gameFlag[a + ':' + flag] ? 1 : 0) - (gameFlag[b + ':' + flag] ? 1 : 0)) || ((gameCount[a] || 0) - (gameCount[b] || 0)));
      const g = games[0];
      plan.push({ game: g, flag });
      useCount[flag] = (useCount[flag] || 0) + 1; gameFlag[g + ':' + flag] = true; gameCount[g] = (gameCount[g] || 0) + 1;
    }
    return plan;
  };

  /* ---------- run one scene and wait for it to say "done" ---------- */
  function runScene(Cls, args, wipe) {
    return new Promise(resolve => { app.go(new Cls(Object.assign({}, args, { done: resolve })), wipe); });
  }

  /* Each country gets every activity. Shuffle without repeating a country or activity back to back. */
  const STORY_GAMES = ['jigsaw', 'build', 'catch', 'paint'];
  const COUNTRY_COUNT = 3;

  function storyOrder(countries) {
    const order = [];
    function arrange(remaining) {
      if (!remaining.length) return true;
      const last = order[order.length - 1];
      const candidates = FF.shuffle(remaining.filter(step => !last || (
        step.country !== last.country && step.game !== last.game
      )));
      for (const step of candidates) {
        order.push(step);
        if (arrange(remaining.filter(other => other !== step))) return true;
        order.pop();
      }
      return false;
    }
    arrange(countries.flatMap(country => STORY_GAMES.map(game => ({ country, game }))));
    return order;
  }

  app.runSession = async function (options) {
    options = options && typeof options === 'object' ? options : {};
    const tok = ++app.token;
    const p = app.profile;
    p.lastDate = today();
    app.save();
    app.surprise.stop();
    FF.story.progress.hide();
    FF.ui.buntingG.innerHTML = '';
    FF.ui.slotPos = [];
    const region = ['africa', 'asia'].includes(options.region) ? options.region : FF.pick(['africa', 'asia']);
    FF.useRegion(region);
    const recent = (p.recent || []).slice(-COUNTRY_COUNT);
    const featured = region === 'africa' ? FF.C.countries.find(country => country.id === 'sudan') : null;
    const available = FF.C.countries.filter(country => country !== featured);
    let countries = (featured ? [featured] : [])
      .concat(FF.shuffle(available.filter(country => !recent.includes(country.id))),
        FF.shuffle(available.filter(country => recent.includes(country.id))))
      .slice(0, COUNTRY_COUNT);
    if (options.countryIds?.length === COUNTRY_COUNT) {
      const chosen = options.countryIds.map(id => FF.C.countries.find(country => country.id === id));
      if (chosen.every(Boolean) && new Set(chosen).size === COUNTRY_COUNT) countries = chosen;
    }
    p.lastRegion = region;
    p.recent = countries.map(country => country.id);
    app.save();
    FF.audio.preloadVoice('puzzleOpening');
    const artwork = FF.flags.preloadPictures();
    await FF.pip.char.ready;
    if (tok !== app.token) return;
    await runScene(FF.story.Opening, { region }, false);
    if (tok !== app.token) return;

    FF.ui.showTop(true);
    FF.story.progress.show(countries);
    await runScene(FF.games.map3, {
      country: countries[0], countries, fromGlobe: true,
      level: options.level || levelFor(p, countries[0].id, 'map'),
      learned: learnedList(p)
    }, false);
    if (tok !== app.token) return;
    countries.forEach(({ id }) => {
      p.flags[id] = Object.assign({}, p.flags[id], { learned: true });
    });
    app.save();
    await artwork;
    if (tok !== app.token) return;
    app.surprise.start();

    // One shared sorting round is always the first activity after the map.
    await runScene(FF.games.sort, { country: countries[0], countries });
    if (tok !== app.token) return;
    FF.story.progress.show(countries);

    const completed = {};
    for (const { country, game } of storyOrder(countries)) {
      await runScene(FF.story.StepIntro, { country, game });
      if (tok !== app.token) return;
      const { id } = country;
      await runScene(FF.games[game], { country, countries, level: options.level || levelFor(p, id, game), learned: learnedList(p) });
      if (tok !== app.token) return;
      const plays = p.plays[id] || (p.plays[id] = {});
      plays[game] = (plays[game] || 0) + 1;
      completed[id] = (completed[id] || 0) + 1;
      FF.story.progress.update(id, completed[id]);
      app.save();
    }
    app.surprise.stop();

    for (const country of countries) {
      FF.story.progress.update(country.id);
      await runScene(FF.story.Reveal, { country, countries });
      if (tok !== app.token) return;
      p.flags[country.id] = Object.assign({}, p.flags[country.id], { learned: true, done: true });
      app.save();
    }

    FF.story.progress.hide();
    FF.ui.showTop(false);
    app.go(new FF.story.Finish({ countries }));
  };
  app.paradeAndGoodbye = async function (tok) {
    const p = app.profile;
    FF.ui.showTop(false);
    await runScene(FF.scenes.Parade, { learned: learnedList(p) });
    if (tok !== app.token) return;
    app.go(new FF.scenes.Goodbye({}));
  };

  /* ---------- surprises: one every couple of minutes, only during games ---------- */
  app.surprise = {
    timer: null, last: 0,
    start() {
      this.stop();
      this.last = performance.now();
      this.timer = setInterval(() => {
        const sc = FF.current;
        const now = performance.now();
        if (!sc || !(sc instanceof FF.games.GameBase) || sc.finished || FF.drag.active) return;
        if (now - this.last < FF.rand(105000, 135000)) return;
        this.last = now;
        FF.ui.bubbleSurprise(sc);
      }, 4000);
    },
    stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
  };

  /* ---------- full screen on phones and tablets ----------
     Browsers only allow full screen after a tap, so the first tap (e.g. PLAY) hides the
     browser's address bar and tabs and turns the game sideways. If the child leaves full
     screen (back button / swipe), the next tap goes back in. Computers with a mouse are left alone.
     iPhone Safari has no full-screen switch for web pages: there, "Add to Home Screen"
     opens the game full screen (see manifest.json and the apple-* tags in index.html). */
  app.fullScreen = {
    isTouch: () => window.matchMedia && window.matchMedia('(pointer: coarse)').matches,
    isOn: () => !!(document.fullscreenElement || document.webkitFullscreenElement),
    isApp: () => (window.matchMedia && window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) || window.navigator.standalone === true,
    enter() {
      if (this.isOn() || this.isApp() || !this.isTouch()) return;
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) return;                                   // iPhone Safari: not supported
      try {
        const r = req.call(el, { navigationUI: 'hide' });
        const lock = () => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) { /* not allowed */ } };
        if (r && r.then) r.then(lock).catch(() => {}); else lock();
      } catch (e) { /* the browser said no: the game still works in the normal window */ }
    },
    watch() {
      const go = () => this.enter();
      // pointerup / touchend / click count as a real tap for the browser (pointerdown on touch does not)
      ['pointerup', 'touchend', 'click'].forEach(t => window.addEventListener(t, go, { capture: true, passive: true }));
    }
  };

  // Direct preview lets sorting be tested without replaying the opening or map.
  app.previewSort = async function () {
    const tok = ++app.token;
    app.surprise.stop();
    FF.useRegion('asia');
    FF.story.progress.hide();
    await FF.flags.preloadPictures();
    if (tok !== app.token) return;
    const countries = FF.shuffle(FF.C.countries).slice(0, 3);
    app.go(new FF.games.sort({ country: countries[0], countries, preview: true }), false);
  };

  /* ---------- boot ---------- */
  function boot() {
    FF.initStage();
    FF.art.initDefs();
    FF.three.init();
    // the title screen first; everything else loads quietly once it is showing
    FF.three.preloadBg(['festival.jpg']);
    FF.three.chars.preload();
    setTimeout(() => {
      FF.three.preloadBg(['river-meadow.png']);
      FF.three.preloadBg(['ocean.jpg'], true);
      FF.flags.preloadPictures();
    }, 1200);
    FF.pngArt.load();
    FF.ui.init();
    FF.pip.init();
    FF.audio.setMusicOn(app.store.settings.music !== false);
    FF.ui.refreshMusic();
    // any first touch unlocks sound (browsers block audio until a tap)
    const unlock = () => { FF.audio.init(); window.removeEventListener('pointerdown', unlock, true); };
    window.addEventListener('pointerdown', unlock, true);
    app.fullScreen.watch();
    if (new URLSearchParams(location.search).get('game') === 'sort') app.previewSort();
    else app.go(new FF.scenes.Title(), false);
    FF.debug.init();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.FF);

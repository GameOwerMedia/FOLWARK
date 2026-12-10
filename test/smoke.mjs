#!/usr/bin/env node
/**
 * Headless smoke test for the single-file game. No npm packages.
 *
 *   node test/smoke.mjs
 *
 * Uses the system Chrome DevTools protocol. Set CHROME_PATH if chrome
 * is not on the default path.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pageUrl = 'file://' + join(root, 'index.html');
const port = 9300 + Math.floor(Math.random() * 500);
const failures = [];
const check = (cond, msg) => { if (!cond) failures.push(msg); };

function chromeBin() {
  const cands = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  return cands.find(p => existsSync(p));
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.next = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data);
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        this.errors.push(d.exception?.description || d.text || 'exception');
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        this.errors.push(msg.params.args.map(a => a.value ?? a.description ?? '').join(' '));
      }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.next;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true
    });
    if (result.exceptionDetails) {
      const d = result.exceptionDetails;
      throw new Error(d.exception?.description || d.text || 'eval failed');
    }
    return result.result?.value;
  }
}

async function connect(port) {
  let wsUrl = '';
  for (let i = 0; i < 50 && !wsUrl; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      wsUrl = list.find(t => t.type === 'page')?.webSocketDebuggerUrl || '';
    } catch { /* chrome still booting */ }
    if (!wsUrl) await delay(100);
  }
  if (!wsUrl) throw new Error('Chrome DevTools endpoint did not come up');
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', () => reject(new Error('devtools websocket failed')));
  });
  return new CDP(ws);
}

async function waitFor(cdp, expr, ms = 5000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (await cdp.eval(expr)) return;
    await delay(40);
  }
  throw new Error('timed out waiting for ' + expr);
}

const bin = chromeBin();
if (!bin) {
  console.error('smoke: no Chrome/Chromium binary found');
  process.exit(1);
}
const profile = await mkdtemp(join(tmpdir(), 'folwark-smoke-'));
const chrome = spawn(bin, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' });

try {
  const cdp = await connect(port);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440, height: 900, deviceScaleFactor: 1, mobile: false
  });
  await cdp.send('Page.navigate', { url: pageUrl });
  await waitFor(cdp, `!!document.getElementById('beginBtn')`);
  const doc = await cdp.eval(`({
    compat: document.compatMode,
    lang: document.documentElement.lang,
    viewport: document.querySelector('meta[name="viewport"]')?.getAttribute('content') || '',
    tabs: [...document.querySelectorAll('.tabs [role="tab"]')].map(b => b.getAttribute('aria-selected'))
  })`);
  check(doc.compat === 'CSS1Compat', 'doctype should put the page in standards mode, got ' + doc.compat);
  check(doc.lang === 'en', 'the page language should be English');
  check(/width=device-width/.test(doc.viewport), 'a viewport meta is missing');
  check(doc.tabs.join(',') === 'true,false,false,false,false', 'tabs need aria-selected, got ' + doc.tabs.join(','));
  await cdp.eval(`document.activeElement && document.activeElement.blur()`);

  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space' });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space' });
  await delay(400);
  const titled = await cdp.eval(`({
    week: window.F.state().week,
    intro: !document.getElementById('intro').classList.contains('off')
  })`);
  check(titled.week === 0 && titled.intro, 'Space on the title screen must not start the week');

  await cdp.eval(`document.getElementById('beginBtn').click()`);
  await waitFor(cdp, `!!document.querySelector('#mBody button[data-sp="pig"]')`);
  const meters = await cdp.eval(`(() => {
    const row = (sp, label) => {
      const btn = document.querySelector('#mBody button[data-sp="' + sp + '"]');
      const line = [...btn.querySelectorAll('.srow')].find(r => r.querySelector('em').textContent === label);
      return line.querySelectorAll('.st.on').length;
    };
    return {
      n: document.querySelectorAll('#mBody button[data-sp]').length,
      pigPol: row('pig', 'Politics'), pigPow: row('pig', 'Power'),
      dogPol: row('dog', 'Politics'), henBr: row('hen', 'Breeds')
    };
  })()`);
  check(meters.n === 8, 'choose screen should offer 8 species');
  check(meters.pigPol === 5 && meters.pigPow === 2, 'pig ratings should be politics 5, power 2');
  check(meters.dogPol === 1 && meters.henBr === 5, 'dog politics and hen breeds should not all be full stars');

  await cdp.eval(`document.querySelector('#mBody button[data-sp="pig"]').click()`);
  await waitFor(cdp, `!document.getElementById('modal').classList.contains('on')`);
  const started = await cdp.eval(`(() => {
    const s = window.F.state();
    const leader = window.F.roster().find(a => a.role === 'leader');
    return {
      s, leaderSpecies: leader && leader.species, perks: leader && leader.perks.length,
      journal: document.getElementById('feedJ').innerText,
      official: document.getElementById('feedO').innerText,
      regime: document.getElementById('regimeChip').textContent,
      bad: window.F.problems()
    };
  })()`);
  check(started.leaderSpecies === 'pig', 'choosing pig should put a pig in the farmhouse');
  check(started.s.rulers === 'pigs', 'the constitution should follow the pigs');
  check(/rebellion/i.test(started.journal), 'the journal should record the rebellion');
  check(started.official.length > 20, 'the official history should have an opening line');
  check(started.perks >= 1, 'the leader should be born with a perk');
  check(started.regime.length > 3, 'the regime should be named');
  check(started.bad.length === 0, 'start state has bad numbers: ' + started.bad.join('; '));
  const books = await cdp.eval(`(() => {
    const donkeys = window.F.roster().filter(a => a.species === 'donkey').map(a => a.sex);
    const off = document.getElementById('feedO').innerHTML;
    return {
      females: donkeys.filter(s => s === 'f').length,
      males: donkeys.filter(s => s === 'm').length,
      dated: /class="t"/.test(off) && /Y\\d/.test(off),
      mouth: window.F.mouthpiece()
    };
  })()`);
  check(books.females >= 1 && books.males >= 1, 'the founding herd needs a jack and a jenny');
  check(books.dated, 'the official history should carry a date, like the journal');
  check(books.mouth === 'Squealer', 'Squealer should read the quota while he is alive, got ' + books.mouth);

  await cdp.eval(`(() => {
    window.F.set('elections', 0.9);
    window.F.set('repression', 0.1);
  })()`);
  const managed = await cdp.eval(`document.getElementById('regimeChip').textContent`);
  check(managed === 'MANAGED DEMOCRACY', 'high elections and low repression under pig rule should be managed democracy, got ' + managed);

  await cdp.eval(`document.querySelector('#constChips button[data-r="any"]').click()`);
  const amended = await cdp.eval(`({
    rulers: window.F.state().rulers,
    note: document.getElementById('constNote').textContent
  })`);
  check(amended.rulers === 'any', 'constitution chip should switch to any animal');
  check(/turmoil/i.test(amended.note), 'amending should start weeks of turmoil');
  await cdp.eval(`document.querySelector('#constChips button[data-r="dogs"]').click()`);
  const blocked = await cdp.eval(`window.F.state().rulers`);
  check(blocked === 'any', 'a second amendment during turmoil should be ignored');

  await cdp.eval(`document.querySelector('.tabs button[data-tab="decrees"]').click()`);
  const tabSel = await cdp.eval(`document.getElementById('tabbtn-decrees').getAttribute('aria-selected') + '/' + document.getElementById('tabbtn-rule').getAttribute('aria-selected')`);
  check(tabSel === 'true/false', 'opening Decrees should move aria-selected, got ' + tabSel);
  await cdp.eval(`[...document.querySelectorAll('#decrees button')].find(b => /Amnesty/i.test(b.innerText)).click()`);
  const amnesty = await cdp.eval(`document.getElementById('feedJ').innerText`);
  check(/amnesty/i.test(amnesty), 'amnesty should be written in the journal');

  await cdp.eval(`[...document.querySelectorAll('#decrees button')].find(b => /Snap election/i.test(b.innerText)).click()`);
  const election = await cdp.eval(`({
    title: document.getElementById('mTitle').textContent,
    body: document.getElementById('mBody').innerText
  })`);
  check(/election/i.test(election.title), 'snap election should open the ballot, got ' + election.title);
  check(/%/.test(election.body), 'a contested count should show a percentage');
  await cdp.eval(`document.querySelector('#mBtns button').click()`);

  await cdp.eval(`document.querySelector('.tabs button[data-tab="herd"]').click()`);
  const herd = await cdp.eval(`(() => {
    const rows = [...document.querySelectorAll('#herd .hrow')];
    return {
      rows: rows.length,
      imgs: rows.filter(r => (r.querySelector('img')?.src || '').startsWith('data:')).length,
      alive: window.F.state().alive
    };
  })()`);
  check(herd.rows === herd.alive && herd.imgs === herd.rows, 'every living animal should have a portrait in the herd');

  await cdp.eval(`document.getElementById('leaderPic').click()`);
  const papers = await cdp.eval(`document.getElementById('mBody').innerText`);
  check(/thirst/i.test(papers) && /perk/i.test(papers), 'the leader papers should show thirst and perks');
  await cdp.eval(`document.querySelector('#mBtns button').click()`);

  await cdp.eval(`document.querySelector('.tabs button[data-tab="market"]').click()`);
  const traded = await cdp.eval(`(() => {
    const before = window.F.state().meat;
    const btn = [...document.querySelectorAll('#market button')].find(b => /Buy meat/i.test(b.innerText));
    if (!btn || btn.disabled) return { disabled: true, before };
    btn.click();
    return { disabled: false, before, after: window.F.state().meat, bad: window.F.problems() };
  })()`);
  check(!traded.disabled && traded.after > traded.before, 'the gate should sell meat for grain');
  check(!traded.bad || traded.bad.length === 0, 'trade left bad numbers');
  const donkeyOffer = await cdp.eval(`[...document.querySelectorAll('#market button')].some(b => /Buy a donkey/i.test(b.innerText))`);
  check(donkeyOffer, 'the gate should offer a donkey');

  await cdp.eval(`document.querySelector('.tabs button[data-tab="build"]').click()`);
  await cdp.eval(`[...document.querySelectorAll('#builds button')].find(b => /Windmill/i.test(b.innerText)).click()`);
  const placing = await cdp.eval(`!!document.querySelector('#builds button.placing')`);
  check(placing, 'choosing the windmill should arm placement');
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
  const cancelled = await cdp.eval(`!document.querySelector('#builds button.placing')`);
  check(cancelled, 'Escape should cancel placement');

  await cdp.eval(`[...document.querySelectorAll('#builds button')].find(b => /Windmill/i.test(b.innerText)).click()`);
  const map = await cdp.eval(`(() => {
    const r = document.getElementById('map').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  })()`);
  let placed = false;
  for (let gy = 0.28; gy <= 0.62 && !placed; gy += 0.08) {
    for (let gx = 0.52; gx <= 0.74 && !placed; gx += 0.06) {
      const x = map.x + map.w * gx;
      const y = map.y + map.h * gy;
      await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
      placed = await cdp.eval(`window.F.state().building === 'windmill'`);
    }
  }
  check(placed, 'clicking open ground should start the windmill');
  const built = await cdp.eval(`window.F.step(8)`);
  check(built.errs.length === 0, 'week step errors: ' + (built.errs || []).join(' | '));
  check(built.built.includes('windmill'), 'the windmill should finish after its weeks of labor');
  check(built.bad.length === 0, 'after the build: ' + built.bad.join('; '));

  await cdp.eval(`document.querySelector('.tabs button[data-tab="rule"]').click()`);
  await cdp.eval(`[...document.querySelectorAll('#court button')].find(b => /scapegoat/i.test(b.innerText)).click()`);
  const court = await cdp.eval(`({
    title: document.getElementById('mTitle').textContent,
    n: document.querySelectorAll('#mBtns button').length
  })`);
  check(/blame/i.test(court.title) && court.n >= 2, 'naming a scapegoat should offer the species');
  await cdp.eval(`document.querySelector('#mBtns button:last-child').click()`);

  const spring = await cdp.eval(`(() => {
    const left = 11 - window.F.state().week;
    const r = window.F.step(Math.max(0, left));
    return { week: r.week, water: r.water, errs: r.errs, bad: r.bad };
  })()`);
  const summer = await cdp.eval(`(() => {
    const r = window.F.step(23 - window.F.state().week);
    return { week: r.week, season: r.season, water: r.water, errs: r.errs, bad: r.bad, alive: r.alive };
  })()`);
  const winter = await cdp.eval(`(() => {
    const r = window.F.step(47 - window.F.state().week);
    const young = window.F.roster().filter(a => a.age < 50 && ['horse','donkey','cow','goat','sheep','hen'].includes(a.species));
    return { week: r.week, water: r.water, errs: r.errs, bad: r.bad, alive: r.alive, young: young.length,
      food: r.food, grass: r.grass, meat: r.meat };
  })()`);
  check(spring.errs.length + summer.errs.length + winter.errs.length === 0, 'season steps threw');
  check(spring.bad.length + summer.bad.length + winter.bad.length === 0, 'NaN or negative stocks across the year');
  check(summer.season === 'Summer' && summer.water < spring.water, 'summer should drain the waterhole (' + spring.water + ' → ' + summer.water + ')');
  check(winter.water > summer.water, 'the hole should refill after summer (' + summer.water + ' → ' + winter.water + ')');
  check(winter.young > 0, 'horses, grazers or hens should be born within a year');
  check(winter.alive >= 8 && winter.alive <= 46, 'population should stay inside the cap, got ' + winter.alive);
  check(winter.food >= 0 && winter.grass >= 0 && winter.meat >= 0, 'stocks went negative');

  const both = await cdp.eval(`({
    j: document.getElementById('feedJ').innerText.length,
    o: document.getElementById('feedO').innerText.length,
    foodW: document.getElementById('chFood').width,
    moodW: document.getElementById('chMood').width
  })`);
  check(both.j > 30 && both.o > 30, 'journal and official history should both keep writing');
  check(both.foodW > 20 && both.moodW > 20, 'the mood charts should have painted');

  const pausedAt = await cdp.eval(`window.F.state().week`);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space' });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space' });
  await delay(500);
  const paused = await cdp.eval(`({
    week: window.F.state().week,
    water: window.F.state().water,
    paused: document.getElementById('spPause').classList.contains('paused')
  })`);
  check(paused.paused && paused.week === pausedAt, 'Space should freeze the week');

  await cdp.eval(`document.getElementById('spPlus').click()`);
  await cdp.eval(`document.getElementById('spPlus').click()`);
  const advanced = await (async () => {
    const start = await cdp.eval(`window.F.state().week`);
    const t = Date.now();
    while (Date.now() - t < 1600) {
      const open = await cdp.eval(`document.getElementById('modal').classList.contains('on')`);
      if (open) await cdp.eval(`document.querySelector('#mBtns button') && document.querySelector('#mBtns button').click()`);
      await delay(80);
    }
    const end = await cdp.eval(`window.F.state()`);
    return { start, end: end.week, bad: await cdp.eval(`window.F.problems()`) };
  })();
  check(advanced.end > advanced.start, 'the clock should advance at a higher speed');
  check(advanced.bad.length === 0, 'realtime play left bad numbers: ' + advanced.bad.join('; '));

  await cdp.send('Page.navigate', { url: pageUrl });
  await waitFor(cdp, `!!document.getElementById('beginBtn')`);
  await cdp.eval(`document.getElementById('beginBtn').click()`);
  await waitFor(cdp, `!!document.querySelector('#mBody button[data-sp="dog"]')`);
  await cdp.eval(`document.querySelector('#mBody button[data-sp="dog"]').click()`);
  await waitFor(cdp, `!document.getElementById('modal').classList.contains('on')`);
  const dogs = await cdp.eval(`(() => {
    window.F.decree('vote');
    const open = document.getElementById('modal').classList.contains('on');
    const body = document.getElementById('mBody').innerText;
    const title = document.getElementById('mTitle').textContent;
    document.querySelector('#mBtns button')?.click();
    window.F.decree('depose');
    const after = window.F.state();
    return { open, title, body, leader: after.leader, alive: after.alive, rulers: after.rulers, bad: window.F.problems() };
  })()`);
  check(dogs.rulers === 'dogs', 'choosing a dog should set the constitution to the dogs');
  check(/election/i.test(dogs.title) && /%/.test(dogs.body), 'a dog ballot should be contested, got ' + dogs.title + ' / ' + dogs.body.slice(0, 140));
  check(dogs.leader && dogs.alive >= 8, 'deposing the dog leader should pass the farmhouse on');
  check(dogs.bad.length === 0, 'dog rule left bad numbers: ' + dogs.bad.join('; '));

  // a slider moved on week 0 must stick, grazers must eat a full meadow, and quiet dilemmas get a lie
  await cdp.send('Page.navigate', { url: pageUrl });
  await waitFor(cdp, `!!document.getElementById('beginBtn')`);
  const quiet = await cdp.eval(`(() => {
    document.getElementById('beginBtn').click();
    const pig = document.querySelector('#mBody button[data-sp="pig"]');
    if (!pig) return { err: 'no pig' };
    pig.click();
    if (!document.getElementById('spPause').classList.contains('paused')) document.getElementById('spPause').click();
    const donkeysBefore = window.F.roster().filter(a => a.species === 'donkey').length;
    window.F.trade('donkey');
    const donkeysAfter = window.F.roster().filter(a => a.species === 'donkey').length;
    window.F.set('inequality', 0.05);
    for (let i = 0; i < 18; i++) window.F.step(1);
    const locked = document.getElementById('oIneq').textContent;
    const beforeMouth = window.F.mouthpiece();
    window.F.retire('Squealer');
    const afterMouth = window.F.mouthpiece();
    const alivePig = window.F.roster().some(a => a.name === afterMouth && a.species === 'pig');
    function take(id, which, phrase) {
      window.F.dilemma(id);
      const buttons = [...document.querySelectorAll('#mBtns button')];
      const btn = buttons[which] || buttons[buttons.length - 1];
      if (btn) btn.click();
      return document.getElementById('feedO').innerText.includes(phrase);
    }
    const lies = {
      hens: take('rats', 1, 'cleared the granary'),
      poison: take('rats', 0, 'Not a grain'),
      watch: take('fox', 0, 'walked the fence'),
      pour: take('whiskey', 1, 'poured away')
    };
    window.F.dilemma('fox');
    const riskBtns = [...document.querySelectorAll('#mBtns button')];
    const risk = riskBtns.find(b => /Risk/i.test(b.textContent)) || riskBtns[riskBtns.length - 1];
    if (risk) risk.click();
    const riskText = document.getElementById('feedO').innerText;
    lies.risk = /sudden illness|found to be nothing/.test(riskText);
    window.F.set('inequality', 1);
    let minGrass = 999, maxHunger = 0;
    for (let i = 0; i < 16; i++) {
      const r = window.F.step(1);
      minGrass = Math.min(minGrass, r.grass);
      for (const a of window.F.roster()) if (['horse','cow','sheep','goat','donkey'].includes(a.species)) maxHunger = Math.max(maxHunger, a.hunger);
    }
    return { locked, beforeMouth, afterMouth, alivePig, lies, minGrass, maxHunger: +maxHunger.toFixed(3), bad: window.F.problems(), donkeysBefore, donkeysAfter };
  })()`);
  check(quiet.donkeysAfter === quiet.donkeysBefore + 1, 'buying a donkey should add one to the herd');
  check(quiet.locked === '5', 'a lever moved before the first week should not drift yet, got ' + quiet.locked);
  check(quiet.beforeMouth === 'Squealer' && quiet.afterMouth !== 'Squealer' && quiet.alivePig, 'a dead Squealer should not keep announcing, got ' + quiet.afterMouth);
  check(quiet.lies && quiet.lies.hens && quiet.lies.poison && quiet.lies.watch && quiet.lies.pour && quiet.lies.risk, 'dilemma outcomes should reach the official history: ' + JSON.stringify(quiet.lies));
  check(quiet.minGrass > 100 && quiet.maxHunger < 0.6, 'grazers should not go hungry while the meadow still has grass (grass ' + quiet.minGrass + ', hunger ' + quiet.maxHunger + ')');
  check(!quiet.bad || quiet.bad.length === 0, 'quiet-farm checks left bad numbers');

  // a hen cannot keep the farmhouse after the commandments say pigs only
  await cdp.send('Page.navigate', { url: pageUrl });
  await waitFor(cdp, `!!document.getElementById('beginBtn')`);
  const law = await cdp.eval(`(() => {
    document.getElementById('beginBtn').click();
    document.querySelector('#mBody button[data-sp="hen"]').click();
    const was = window.F.roster().find(a => a.role === 'leader');
    document.querySelector('#constChips button[data-r="pigs"]').click();
    const now = window.F.roster().find(a => a.role === 'leader');
    const note = document.getElementById('feedJ').innerText;
    for (let i = 0; i < 8; i++) window.F.step(1);
    const later = window.F.roster().find(a => a.role === 'leader');
    return { was: was && was.species, now: now && now.species, later: later && later.species, note, week: window.F.state().week };
  })()`);
  check(law.was === 'hen' && law.now === 'pig', 'pigs-only should unseat a hen at once, got ' + law.was + ' → ' + law.now);
  check(/may no longer rule/i.test(law.note), 'the journal should record the unseating');
  check(law.later === 'pig', 'the farmhouse should still be a pig after the turmoil starts');

  // collapse must burn the old journal, date, constitution and slider lock
  await cdp.send('Page.navigate', { url: pageUrl });
  await waitFor(cdp, `!!document.getElementById('beginBtn')`);
  const restarted = await cdp.eval(`(async () => {
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    document.getElementById('beginBtn').click();
    for (let i = 0; i < 40 && !document.querySelector('#mBody button[data-sp="dog"]'); i++) await sleep(30);
    document.querySelector('#mBody button[data-sp="dog"]').click();
    for (let i = 0; i < 40 && document.getElementById('modal').classList.contains('on'); i++) await sleep(20);
    if (!document.getElementById('spPause').classList.contains('paused')) document.getElementById('spPause').click();
    document.querySelector('.tabs button[data-tab="decrees"]').click();
    [...document.querySelectorAll('#decrees button')].find(b => /Amnesty/i.test(b.innerText)).click();
    for (let i = 0; i < 10; i++) window.F.step(1);
    window.F.set('inequality', 0.9);
    const oldHeader = document.getElementById('hdrDate').innerText;
    for (const a of window.F.roster()) if (a.species !== 'dog') window.F.retire(a.name);
    document.getElementById('spPlus').click();
    document.getElementById('spPlus').click();
    document.getElementById('spPlus').click();
    let title = '';
    for (let i = 0; i < 120; i++) {
      await new Promise(r => requestAnimationFrame(r));
      title = document.getElementById('modal').classList.contains('on') ? document.getElementById('mTitle').textContent : '';
      if (/History of the Farm/i.test(title)) break;
    }
    const journal = [...document.getElementById('feedJ').children].map(n => n.innerText);
    const official = document.getElementById('feedO').innerText;
    const officialHtml = document.getElementById('feedO').innerHTML;
    const chips = [...document.querySelectorAll('#constChips button')].filter(b => b.classList.contains('on')).map(b => b.dataset.r);
    const snap = {
      title, week: window.F.state().week,
      header: document.getElementById('hdrDate').innerText,
      oldHeader, journal, official, dated: /Y1/.test(officialHtml), chips
    };
    const btn = [...document.querySelectorAll('#mBtns button')].pop();
    if (btn) btn.click();
    for (let i = 0; i < 40 && !document.querySelector('#mBody button[data-sp="pig"]'); i++) await sleep(20);
    document.querySelector('#mBody button[data-sp="pig"]').click();
    if (!document.getElementById('spPause').classList.contains('paused')) document.getElementById('spPause').click();
    const seen = new Set(window.F.roster().map(a => a.name));
    let born = 0;
    let bad = [];
    let ineqAt72 = null;
    for (let i = 0; i < 120; i++) {
      const r = window.F.step(1);
      if (r.bad && r.bad.length) bad = bad.concat(r.bad);
      if (r.errs && r.errs.length) return { snap, err: r.errs[0] };
      for (const a of window.F.roster()) if (!seen.has(a.name)) { seen.add(a.name); born++; }
      if (i === 71) ineqAt72 = document.getElementById('oIneq').textContent;
    }
    const st = window.F.state();
    return {
      snap, bad: bad.slice(0, 6), born, ineqAt72, week: st.week, alive: st.alive,
      ineq: document.getElementById('oIneq').textContent,
      prop: document.getElementById('oProp').textContent,
      food: st.food, meat: st.meat, grass: st.grass, water: st.water
    };
  })()`);
  check(/History of the Farm/i.test(restarted.snap && restarted.snap.title), 'an all-dog farm should fall, got ' + (restarted.snap && restarted.snap.title));
  check(restarted.snap && restarted.snap.week === 0, 'collapse should return the clock to week 0');
  check(restarted.snap && /Year 1/.test(restarted.snap.header) && /Week 1/.test(restarted.snap.header), 'the date plaque should not keep the fallen year, got ' + (restarted.snap && restarted.snap.header) + ' (was ' + (restarted.snap && restarted.snap.oldHeader) + ')');
  check(restarted.snap && restarted.snap.journal.length === 1 && /collapse/i.test(restarted.snap.journal[0]), 'the journal should burn down to the collapse line, got ' + JSON.stringify(restarted.snap && restarted.snap.journal));
  check(restarted.snap && restarted.snap.chips.join(',') === 'pigs', 'a new rebellion should not keep the old constitution tile, got ' + (restarted.snap && restarted.snap.chips));
  check(restarted.snap && /different/i.test(restarted.snap.official) && restarted.snap.dated && !/amnesty/i.test(restarted.snap.official), 'the official history should start clean and dated');
  check(Number(restarted.ineqAt72) >= 22, 'a slider moved in the fallen farm should not lock drift in the next one, got ' + restarted.ineqAt72);
  check(restarted.week >= 100 && restarted.alive <= 46 && restarted.alive >= 8, 'a 120-week run should stay inside the population cap, got week ' + restarted.week + ' alive ' + restarted.alive);
  check(restarted.food >= 0 && restarted.meat >= 0 && restarted.grass >= 0 && restarted.water >= 0, 'stocks went negative in the long run');
  check(restarted.born > 0, 'someone should be born across 120 weeks');
  check(!restarted.bad || restarted.bad.length === 0, 'long run bad numbers: ' + (restarted.bad || []).join('; '));
  check(!restarted.err, restarted.err || '');

  check(cdp.errors.length === 0, 'console errors: ' + cdp.errors.join(' | '));

  if (failures.length) {
    console.error('smoke failed:');
    for (const f of failures) console.error('  - ' + f);
    process.exitCode = 1;
  } else {
    console.log('smoke ok — choose, levers, constitution, decrees, election, herd, build, market, court, a full year, pause, dog ballot, restart, succession, chronicles');
  }
} catch (err) {
  console.error('smoke crashed: ' + (err && err.stack || err));
  process.exitCode = 1;
} finally {
  await new Promise(resolve => {
    chrome.once('exit', resolve);
    chrome.kill('SIGKILL');
    setTimeout(resolve, 1500);
  });
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}

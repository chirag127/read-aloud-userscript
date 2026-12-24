import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const source = readFileSync(new URL('../read-aloud.user.js', import.meta.url), 'utf8');
const article = `<title>Reader fixture</title><html lang="en-US"><body><nav>Site navigation</nav><article><header><h1>Actual heading</h1><p>By Ada</p></header><p>First paragraph. Second sentence.</p><div class="advertisement">Buy noise</div><h2>Section heading</h2><p>Another paragraph with <a href="#">useful linked words</a>.</p><ul><li>First list item</li><li>Second list item</li></ul><pre>secret code</pre><figure><figcaption>Image caption</figcaption></figure><section id="comments">Comment noise</section></article></body></html>`;
function boot(t, html = article, stored = {}) {
  const dom = new JSDOM(html, { url: 'https://example.test/story', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  let root;
  const attach = w.Element.prototype.attachShadow;
  w.Element.prototype.attachShadow = function (options) { root = attach.call(this, options); return root; };
  const spoken = [], requests = [], timers = [];
  let voices = [];
  const synth = new w.EventTarget();
  // Web Speech cancel clears queued speech but does not reset the paused flag.
  Object.assign(synth, {
    paused: false, active: null, pending: [],
    getVoices: () => voices,
    speak(u) { spoken.push(u); if (this.paused) this.pending.push(u); else this.active = u; },
    cancel() { this.active = null; this.pending = []; },
    pause() { this.paused = true; },
    resume() { this.paused = false; if (this.pending.length) this.active = this.pending.shift(); }
  });
  w.speechSynthesis = synth;
  w.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  w.GM_getValue = (k, fallback) => stored[k] ?? fallback;
  w.GM_setValue = (k, value) => { stored[k] = JSON.parse(JSON.stringify(value)); };
  const menus = new Map();
  w.GM_registerMenuCommand = (label, fn) => menus.set(label, fn);
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  w.HTMLDialogElement.prototype.close = function () { this.open = false; };
  const scrolls = [];
  w.scrollTo = options => scrolls.push(options);
  w.GM_xmlhttpRequest = options => { const req = { ...options, aborted: false }; requests.push(req); return { abort() { req.aborted = true; options.onabort?.(); } }; };
  const timeout = w.setTimeout.bind(w);
  w.setTimeout = (fn, ms, ...args) => { if (ms >= 60000) { timers.push({ fn, ms }); return 10000 + timers.length; } return timeout(fn, ms, ...args); };
  w.eval(source);
  t.after(() => { root?.querySelector('[data-action="stop"]')?.click(); dom.window.close(); });
  const $ = s => root?.querySelector(s);
  const click = name => { if (name === 'open') { menus.get('Open Read Aloud')(); return; } const el = $(`[data-action="${name}"]`); assert.ok(el, `Missing ${name} control`); el.click(); };
  const set = (name, value) => { const el = $(`[name="${name}"]`); assert.ok(el, `Missing ${name} setting`); if (el.type === 'checkbox') el.checked = value; else el.value = value; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  return { w, $, click, set, spoken, requests, synth, stored, timers, menus, scrolls, get root() { return root; }, voices(v) { voices = v; synth.dispatchEvent(new w.Event('voiceschanged')); } };
}

// Removing clone-based filtering would leak noise or mutate the publisher's DOM.
test('extracts structured article without changing source, retaining headings and lists', t => {
  const f = boot(t); const before = f.w.document.querySelector('article').outerHTML;
  f.click('open'); f.click('article');
  const content = f.$('[data-reader-content]').textContent;
  for (const text of ['Actual heading', 'Section heading', 'First list item', 'useful linked words']) assert.ok(content.includes(text));
  for (const text of ['Buy noise', 'Site navigation', 'Comment noise', 'secret code', 'Image caption']) assert.ok(!content.includes(text));
  assert.equal(f.w.document.querySelector('article').outerHTML, before);
  assert.match(f.$('[data-source]').textContent, /example.test/);
});
test('selection and manual fallback are literal text, never HTML', t => {
  const f = boot(t); const range = f.w.document.createRange(); range.selectNodeContents(f.w.document.querySelector('article p')); f.w.getSelection().addRange(range);
  f.click('open'); f.click('selection'); assert.equal(f.$('[data-reader-content]').textContent.trim(), 'By Ada');
  f.set('manualText', '<img src=x onerror=alert(1)>\n\nManual second paragraph.'); f.click('manual');
  assert.match(f.$('[data-reader-content]').textContent, /<img/); assert.equal(f.$('[data-reader-content] img'), null);
  f.click('play'); assert.match(f.spoken.at(-1).text, /<img/);
});
test('no selection reports a useful error instead of silently reading everything', t => {
  const f = boot(t); f.click('open'); f.click('selection'); assert.match(f.$('[role="status"]').textContent, /select/i); assert.equal(f.spoken.length, 0);
});
test('skip settings preserve code and captions when disabled and remove URLs', t => {
  const f = boot(t); f.click('open'); f.set('skipCode', false); f.set('skipCaptions', false); f.click('article');
  assert.match(f.$('[data-reader-content]').textContent, /secret code/); assert.match(f.$('[data-reader-content]').textContent, /Image caption/);
  f.set('manualText', 'Visit https://example.test/long?q=1 then continue.'); f.click('manual'); f.click('play'); assert.equal(f.spoken.at(-1).text, 'Visit then continue.');
});
test('late voices retain selection and disclose local versus remote synthesis', t => {
  const f = boot(t); f.click('open');
  f.voices([{ voiceURI: 'local', name: 'Local voice', lang: 'en-US', localService: true }, { voiceURI: 'remote', name: 'Remote voice', lang: 'fr-FR', localService: false }]);
  assert.match(f.$('[name="voice"]').textContent, /Local voice.*local/i);
  assert.match(f.$('[name="voice"]').textContent, /Remote voice.*remote/i);
  f.set('voice', 'remote'); f.set('language', 'fr-FR'); f.click('article'); f.click('play');
  assert.equal(f.spoken.at(-1).voice.voiceURI, 'remote'); assert.equal(f.spoken.at(-1).lang, 'fr-FR');
});
test('play pause resume seek and stale callbacks obey one playback generation', t => {
  const f = boot(t); f.click('open'); f.click('article'); f.click('play'); const old = f.spoken.at(-1);
  f.click('pause'); assert.match(f.$('[role="status"]').textContent, /paused/i);
  f.click('play'); assert.match(f.$('[role="status"]').textContent, /reading/i);
  f.click('next'); const count = f.spoken.length; old.onend(); assert.equal(f.spoken.length, count);
  f.click('previous'); assert.equal(f.spoken.at(-1).text, 'Actual heading');
  f.click('stop'); f.spoken.at(-1).onend(); assert.match(f.$('[role="status"]').textContent, /stopped/i); assert.equal(f.spoken.length, count + 1);
});
test('paragraph click starts there and completed chunks update progress', t => {
  const f = boot(t); f.click('open'); f.click('article');
  const paragraphs = f.root.querySelectorAll('[data-paragraph]'); paragraphs[3].click();
  assert.equal(f.spoken.at(-1).text, 'Section heading'); assert.equal(paragraphs[3].getAttribute('aria-current'), 'true');
  f.spoken.at(-1).onend(); assert.ok(Number(f.$('progress').value) > 0); assert.match(f.spoken.at(-1).text, /Another paragraph/);
});
test('long text chunking is bounded and retains sentence punctuation and unicode', t => {
  const f = boot(t); f.click('open'); const text = 'One sentence! Really? ' + '😀'.repeat(250) + ' End.';
  f.set('manualText', text); f.click('manual'); f.click('play');
  let i = 0; while (i < f.spoken.length && i < 30) f.spoken[i++].onend();
  assert.ok(f.spoken.every(u => u.text.length <= 240));
  assert.equal(f.spoken.map(u => u.text).join('').replace(/\s/g, ''), text.replace(/\s/g, ''));
  assert.ok(f.spoken.every(u => !/[\uD800-\uDBFF]$/.test(u.text)));
  assert.match(f.$('[role="status"]').textContent, /finished/i);
});
test('invalid stored settings are clamped; only preferences persist by default', t => {
  const f = boot(t, article, { 'readAloud.preferences': { rate: 200, pitch: -1, volume: 99 } }); f.click('open'); f.click('article'); f.click('play');
  assert.equal(f.spoken.at(-1).rate, 2); assert.equal(f.spoken.at(-1).pitch, 0.5); assert.equal(f.spoken.at(-1).volume, 1);
  f.set('rate', '1.4'); assert.equal(f.stored['readAloud.preferences'].rate, 1.4);
  assert.ok(!JSON.stringify(f.stored).includes('First paragraph'));
});
test('sleep timer cannot stop a later playback generation', t => {
  const f = boot(t); f.click('open'); f.set('sleepMinutes', '1'); f.click('article'); f.click('play');
  const expiredTimer = f.timers.find(x => x.ms === 60000);
  f.click('stop'); f.set('sleepMinutes', '0'); f.click('play');
  expiredTimer.fn();
  assert.equal(f.synth.active?.text, 'Actual heading');
  assert.doesNotMatch(f.$('[role="status"]').textContent, /sleep/i);
});
test('speech errors stop rather than skipping silently', t => {
  const f = boot(t); f.click('open'); f.click('article'); f.click('play'); const u = f.spoken.at(-1); u.onerror({ error: 'synthesis-failed' });
  assert.match(f.$('[role="status"]').textContent, /synthesis-failed/); u.onend(); assert.equal(f.spoken.length, 1);
});
test('keyboard shortcuts ignore editable targets and escape closes and stops', t => {
  const f = boot(t); f.click('open'); const input = f.$('[name="manualText"]'); input.focus();
  input.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'r', altKey: true, bubbles: true, composed: true })); assert.equal(f.spoken.length, 0);
  input.blur(); f.click('article'); f.click('play'); f.root.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
  assert.equal(f.$('[role="dialog"]').hidden, true);
});
test('SPA navigation invalidates queued speech and loaded content', t => {
  const f = boot(t); f.click('open'); f.click('article'); f.click('play'); const u = f.spoken.at(-1);
  f.w.history.pushState({}, '', '/different'); f.w.dispatchEvent(new f.w.PopStateEvent('popstate')); u.onend();
  assert.equal(f.spoken.length, 1); assert.equal(f.$('[data-reader-content]').textContent, '');
});
test('sleep timer stops active speech', t => {
  const f = boot(t); f.click('open'); f.set('sleepMinutes', '1'); f.click('article'); f.click('play');
  assert.ok(f.timers.some(x => x.ms === 60000)); f.timers.find(x => x.ms === 60000).fn(); assert.match(f.$('[role="status"]').textContent, /sleep/i);
});
test('optional resume is bound to content fingerprint and stores no article text', t => {
  const stored = {}; const f = boot(t, article, stored); f.click('open'); f.set('rememberPosition', true); f.click('article'); f.click('play'); f.click('next'); f.click('next'); f.click('stop');
  const g = boot(t, article, stored); g.click('open'); g.click('article'); g.click('play'); assert.equal(g.spoken.at(-1).text, 'First paragraph. Second sentence.');
  const h = boot(t, article.replace('First paragraph.', 'Changed paragraph.'), stored); h.click('open'); h.click('article'); h.click('play'); assert.equal(h.spoken.at(-1).text, 'Actual heading');
  assert.ok(!JSON.stringify(stored).includes('Actual heading'));
});
// A paid provider control or automatic cloud fallback would violate the free-only path.
test('free reader exposes no paid provider or credentials and plays without requests', t => {
  const f = boot(t); f.click('open');
  assert.equal(f.$('[name="engine"], [name="azureKey"], [name="region"], [name="cloudConsent"], [data-action="voices"]'), null);
  assert.match(f.root.textContent, /no API key/i);
  f.click('article'); f.click('play');
  assert.equal(f.synth.active?.text, 'Actual heading'); assert.equal(f.requests.length, 0);
});
// Omitting resume on a fresh generation strands these utterances in the paused queue.
for (const action of ['next', 'stop']) test(`paused playback then ${action} starts fresh audible speech`, t => {
  const f = boot(t); f.click('open'); f.click('article'); f.click('play');
  const old = f.spoken.at(-1); f.click('pause'); f.click(action);
  if (action === 'stop') {
    assert.equal(f.synth.active, null); // Stop must not itself restart anything.
    f.click('play');
  }
  assert.equal(f.synth.active?.text, action === 'next' ? 'By Ada' : 'Actual heading');
  assert.equal(f.synth.paused, false); assert.equal(f.synth.pending.length, 0);
  const current = f.synth.active; old.onend(); assert.equal(f.synth.active, current);
});
const voice = (voiceURI, name, lang, localService = true) => ({ voiceURI, name, lang, localService, default: false });
test('automatic voice prefers natural and neural hints within the requested locale', t => {
  const f = boot(t);
  f.voices([voice('basic', 'Basic', 'en-US'), voice('foreign', 'Natural', 'fr-FR'), voice('natural', 'Example Natural', 'en-US', false)]);
  f.click('article'); f.click('play'); assert.equal(f.spoken.at(-1).voice.voiceURI, 'natural');
  f.click('stop'); f.voices([voice('basic', 'Basic', 'en-US'), voice('neural', 'ExampleNeural', 'en-US')]);
  f.click('play'); assert.equal(f.spoken.at(-1).voice.voiceURI, 'neural');
});
test('automatic voice prioritizes exact locale, then same language, never a foreign quality hint', t => {
  const f = boot(t); f.set('language', 'en-AU');
  f.voices([voice('foreign', 'Natural', 'fr-FR'), voice('other', 'Natural', 'en-US'), voice('exact', 'Basic', 'en-AU')]);
  f.click('article'); f.click('play'); assert.equal(f.spoken.at(-1).voice.voiceURI, 'exact');
  f.click('stop'); f.voices([voice('foreign', 'Natural', 'fr-FR'), voice('basic', 'Basic', 'en-GB'), voice('other', 'Natural', 'en-US')]);
  f.click('play'); assert.equal(f.spoken.at(-1).voice.voiceURI, 'other');
  f.click('stop'); f.voices([voice('foreign', 'Natural', 'fr-FR')]); f.click('play');
  assert.equal(f.spoken.at(-1).voice, null); assert.equal(f.spoken.at(-1).lang, 'en-AU');
});
test('explicit saved voice survives late voice loading and outranks natural hints', t => {
  const f = boot(t, article, { 'readAloud.preferences': { voice: 'chosen' } });
  f.click('article'); f.click('play'); assert.equal(f.spoken.length, 0);
  assert.match(f.$('[role="status"]').textContent, /unavailable|loading/i);
  f.voices([voice('natural', 'Natural', 'en-US'), voice('chosen', 'Basic', 'en-US')]);
  assert.equal(f.$('[name="voice"]').value, 'chosen'); f.click('play');
  assert.equal(f.spoken.at(-1).voice.voiceURI, 'chosen');
});
test('missing browser speech reports supported-browser fallback without paid service', t => {
  const f = boot(t); f.w.SpeechSynthesisUtterance = undefined;
  f.click('article'); f.click('play');
  assert.match(f.$('[role="status"]').textContent, /supported browser/i);
  assert.doesNotMatch(f.$('[role="status"]').textContent, /Azure|key|paid/i);
  assert.equal(f.requests.length, 0); assert.equal(f.spoken.length, 0);
});
test('forget position does not restore a previous article position on reload', t => {
  const f = boot(t); f.click('open'); f.set('rememberPosition', true); f.click('article'); f.click('play'); f.click('next'); f.click('stop'); f.click('forget');
  f.click('article'); f.click('play'); assert.equal(f.spoken.at(-1).text, 'Actual heading');
});
test('finished article restarts at beginning after reload with remember enabled', t => {
  const f = boot(t); f.click('open'); f.set('rememberPosition', true); f.set('manualText', 'First.\n\nLast.'); f.click('manual'); f.click('play');
  f.spoken[0].onend(); f.spoken[1].onend(); f.click('manual'); f.click('play'); assert.equal(f.spoken.at(-1).text, 'First.');
});
test('reader renders semantic headings, paragraphs and lists instead of a text button wall', t => {
  const f = boot(t); f.click('open'); f.click('article');
  assert.equal(f.$('[data-reader-content] h1').textContent, 'Actual heading');
  assert.equal(f.root.querySelectorAll('[data-reader-content] ul > li').length, 2);
  assert.ok(f.$('[data-reader-content] p button[data-paragraph]'));
  assert.doesNotMatch(f.$('style').textContent, /max-height:32vh/);
});
test('video player and recommendation junk is rejected with selection/paste fallback', t => {
  const f = boot(t, '<main><video></video><div class="player">0:00 / 12:30</div><div id="related"><h2>Recommended videos</h2><a href="/watch">Another video</a></div></main>');
  f.click('open'); f.click('article'); f.click('play');
  assert.equal(f.$('[data-reader-content]').textContent, '');
  assert.equal(f.spoken.length, 0);
  assert.equal(f.$('[name="manualText"]').closest('details').open, true);
});
test('no persistent launcher; manager menu opens a full-page reader without autoplay', t => {
  const f = boot(t);
  assert.equal(f.$('[data-action="open"]'), null);
  assert.equal(f.root.host.hidden, true);
  assert.equal(f.$('[role="dialog"]').hidden, true);
  assert.equal(f.spoken.length, 0);
  f.menus.get('Open Read Aloud')();
  assert.equal(f.root.host.hidden, false);
  assert.equal(f.$('dialog').open, true);
  assert.match(f.$('style').textContent, /width:100vw/);
  assert.match(f.$('style').textContent, /height:100dvh/);
  assert.equal(f.spoken.length, 0);
});
test('closing restores publisher content, focus and scroll without bringing back a launcher', t => {
  const f = boot(t);
  const link = f.w.document.querySelector('article a'); link.focus();
  const before = f.w.document.body.innerHTML;
  Object.defineProperty(f.w, 'scrollY', { value: 420, configurable: true });
  f.click('open'); f.click('article'); f.click('play'); f.click('close');
  assert.equal(f.synth.active, null);
  assert.equal(f.root.host.hidden, true);
  assert.equal(f.$('dialog').open, false);
  assert.equal(f.w.document.activeElement, link);
  assert.equal(f.scrolls.at(-1).top, 420);
  assert.equal(f.w.document.body.innerHTML, before);
  assert.equal(f.$('[data-action="open"]'), null);
});
test('explicit keyboard shortcut opens reader and starts free playback', t => {
  const f = boot(t);
  f.w.document.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'r', altKey: true, bubbles: true }));
  assert.equal(f.root.host.hidden, false);
  assert.equal(f.synth.active?.text, 'Actual heading');
  f.w.document.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(f.root.host.hidden, true);
  assert.equal(f.synth.active, null);
});

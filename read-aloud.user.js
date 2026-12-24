// ==UserScript==
// @name         Read Aloud
// @namespace    https://github.com/chirag127/userscripts
// @version      1.2.0
// @description  Free browser/OS speech for articles, selections or pasted text. Natural voice preference, paragraph seeking, sleep timer and private preferences. No API key.
// @author       chirag127
// @match        https://*/*
// @match        http://*/*
// @run-at       document-idle
// @noframes
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @license      MIT
// @homepageURL  https://github.com/chirag127/read-aloud-userscript
// @supportURL   https://github.com/chirag127/read-aloud-userscript/issues
// @updateURL    https://raw.githubusercontent.com/chirag127/read-aloud-userscript/main/read-aloud.user.js
// @downloadURL  https://raw.githubusercontent.com/chirag127/read-aloud-userscript/main/read-aloud.user.js
// ==/UserScript==

(() => {
  'use strict';
  if (window.top !== window.self || document.getElementById('read-aloud-reader')) return;
  const synth = window.speechSynthesis;
  const defaults = { rate: 1, pitch: 1, volume: 1, voice: '', language: '', skipCode: true, skipCaptions: true, skipUrls: true, rememberPosition: false, sleepMinutes: 0 };
  const limits = { rate: [0.5, 2], pitch: [0.5, 2], volume: [0, 1], sleepMinutes: [0, 180] };
  function readStore(key, fallback) {
    try { return typeof GM_getValue === 'function' ? GM_getValue(key, fallback) : fallback; } catch { return fallback; }
  }
  function writeStore(key, value) {
    try { if (typeof GM_setValue === 'function') GM_setValue(key, value); } catch { status('Storage unavailable; settings apply to this tab only.'); }
  }
  const saved = readStore('readAloud.preferences', {});
  const prefs = { ...defaults };
  for (const key of Object.keys(defaults)) {
    const value = saved?.[key];
    if (limits[key]) prefs[key] = bound(value ?? defaults[key], key);
    else if (typeof value === typeof defaults[key]) prefs[key] = typeof value === 'string' ? value.slice(0, 200) : value;
  }
  function bound(value, key) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(limits[key][0], Math.min(limits[key][1], n)) : defaults[key];
  }
  const host = document.createElement('div');
  host.id = 'read-aloud-reader';
  host.hidden = true;
  // Closed shadow DOM isolates reader styles; it is not a security boundary.
  const root = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host{all:initial;position:fixed;inset:0;z-index:2147483647;color-scheme:light;font:15px/1.5 system-ui,sans-serif;color:#18232d}
    :host([hidden]){display:none!important}
    *{box-sizing:border-box} [hidden]{display:none!important}
    button,input,select,textarea{font:inherit} button,select,input,textarea{border:1px solid #75838d;border-radius:6px;padding:6px 9px;background:#fff;color:#18232d}
    button{cursor:pointer}button:hover{background:#e6eef3} :focus-visible{outline:3px solid #0072b8;outline-offset:2px}
    button:disabled{opacity:.6;cursor:default}
    [role=dialog]{position:fixed;inset:0;margin:0;background:#fff;color:inherit;border:0;border-radius:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;overflow:auto;overscroll-behavior:contain;padding:24px max(16px,calc((100vw - 820px)/2)) 48px}
    dialog::backdrop{background:#fff}
    h2{margin:0;font-size:22px}h3{margin:12px 0 4px;font-size:18px} p{margin:6px 0} .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
    label{display:flex;gap:6px;align-items:center;flex-wrap:wrap}label.wide{display:block;width:100%}label.wide>input,label.wide>select{width:100%}
    input[type=number]{width:90px}input[type=checkbox]{width:18px;height:18px}textarea{width:100%;min-height:90px}select{max-width:100%}
    .quiet{font-size:13px;color:#435764;overflow-wrap:anywhere}progress{width:100%;height:14px}summary{cursor:pointer;font-weight:600}
    [data-reader-content]{margin-top:24px;border-top:1px solid #b9c5cd;padding-top:16px;font:20px/1.75 Georgia,serif}
    [data-reader-content] p{margin:0 0 16px}[data-reader-content] h1{font-size:2em;line-height:1.2}[data-reader-content] h2{font-size:1.5em;line-height:1.3;margin:24px 0 12px}[data-reader-content] h3{font-size:1.25em}
    [data-reader-content] button{font:inherit;background:transparent;color:inherit}[data-reader-content] li{margin:6px 0}[data-reader-content] blockquote{margin-inline:16px;border-left:2px solid #75838d;padding-left:16px}
    [data-reader-content] pre{white-space:pre-wrap}details{margin:12px 0}dialog{scrollbar-gutter:stable}
    [data-paragraph]{display:block;text-align:left;width:100%;border:0;border-left:4px solid transparent;border-radius:0;padding:8px;white-space:pre-wrap;overflow-wrap:anywhere}
    [data-paragraph][aria-current=true]{border-color:#006daa;background:#e2f1fb} [data-kind^=h]{font-weight:700}
    [role=status]{padding:6px 0;min-height:34px}a{color:#075d92}
    @media(prefers-color-scheme:dark){:host{color-scheme:dark;color:#e8f0f5}[role=dialog],button,input,select,textarea{background:#18232d;color:#e8f0f5}.quiet{color:#c2d0da}button:hover{background:#334b5c}[data-paragraph][aria-current=true]{background:#244a62}a{color:#9bd7ff}}
  `;
  root.append(style);
  function el(tag, attrs = {}, text) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(action, text, parent) {
    const node = el('button', { type: 'button', 'data-action': action }, text);
    parent.append(node); return node;
  }
  const panel = el('dialog', { id: 'reader-panel', role: 'dialog', 'aria-label': 'Read aloud reader', 'aria-modal': 'true' });
  panel.hidden = true; root.append(panel);
  panel.append(el('h2', {}, 'Read aloud'));
  const modes = el('div', { class: 'row' }); panel.append(modes);
  button('article', 'Load article', modes); button('selection', 'Load selection', modes); button('close', 'Close', modes);
  const title = el('h3', {}, 'Choose text to read');
  const source = el('p', { 'data-source': '', class: 'quiet' }); panel.append(title, source);
  const controls = el('div', { class: 'row' }); panel.append(controls);
  button('play', 'Play / resume', controls); button('pause', 'Pause', controls); button('stop', 'Stop', controls);
  button('previous', 'Previous paragraph', controls); button('next', 'Next paragraph', controls);
  const progress = el('progress', { max: '1', value: '0', 'aria-label': 'Reading progress' });
  const progressText = el('p', { class: 'quiet' });
  const statusNode = el('div', { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }, 'Ready. Load text, review it, then press Play.');
  panel.append(progress, progressText, statusNode);
  const settings = el('details'); settings.append(el('summary', {}, 'Voice, playback and privacy')); panel.append(settings);
  const fields = {};
  function field(name, label, type = 'text', parent = settings) {
    const wrapper = el('label', { class: type === 'checkbox' || type === 'number' ? '' : 'wide' });
    wrapper.append(document.createTextNode(label + ' '));
    const node = el(type === 'select' ? 'select' : type === 'textarea' ? 'textarea' : 'input', { name });
    if (!['select', 'textarea'].includes(type)) node.type = type;
    if (limits[name]) { node.min = limits[name][0]; node.max = limits[name][1]; node.step = name === 'sleepMinutes' ? '1' : '0.1'; }
    if (type === 'checkbox') node.checked = prefs[name] ?? false;
    else node.value = prefs[name] ?? '';
    wrapper.append(node); parent.append(wrapper); fields[name] = node; return node;
  }
  function option(select, value, label) { select.append(el('option', { value }, label)); }
  settings.append(el('p', { class: 'quiet' }, 'Free browser/OS voices: no API key or paid service configured by this script. Voice availability and quality vary by browser and OS. Automatic prefers natural/neural name hints in the chosen language; labels do not guarantee quality or local execution.'));
  const voicesSelect = field('voice', 'Browser voice', 'select');
  field('language', 'Language tag (blank = article language)');
  const sliders = el('div', { class: 'row' }); settings.append(sliders);
  field('rate', 'Speed', 'number', sliders); field('pitch', 'Pitch', 'number', sliders); field('volume', 'Volume', 'number', sliders);
  const skips = el('div', { class: 'row' }); settings.append(skips);
  field('skipCode', 'Skip code', 'checkbox', skips); field('skipCaptions', 'Skip captions', 'checkbox', skips); field('skipUrls', 'Skip written URLs', 'checkbox', skips);
  field('sleepMinutes', 'Sleep after minutes (0 = off)', 'number');
  field('rememberPosition', 'Remember paragraph locally for this content', 'checkbox');
  button('forget', 'Forget saved position', settings);
  settings.append(el('p', { class: 'quiet' }, 'Preferences only are saved by default. Local voices run on this device; remote and default voices may send text to the browser vendor. Changing playback settings stops playback; extraction settings apply on reload.'));
  const manual = el('details'); manual.append(el('summary', {}, 'Paste text / manual fallback')); panel.append(manual);
  field('manualText', 'Text to read (not saved)', 'textarea', manual); button('manual', 'Load pasted text', manual);
  panel.append(el('p', { class: 'quiet' }, 'Click a paragraph to read from there. Alt+R: start/stop; Alt+.: pause/resume; Escape: close. Shortcuts ignore editable fields.'));
  const content = el('div', { 'data-reader-content': '', 'aria-label': 'Extracted text' }); panel.append(content);
  document.documentElement.append(host);

  let paragraphs = [], chunks = [], index = 0, generation = 0, state = 'idle';
  let utterance = null, sleepTimer = null, watchdog = null;
  let capturedSelection = '', articleLanguage = document.documentElement.lang || 'en-US', fingerprint = '', pageUrl = location.href;
  let returnFocus = null;
  function status(message) { statusNode.textContent = message; }
  function clean(text) { return String(text || '').replace(/\s+/g, ' ').trim(); }
  function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return (h >>> 0).toString(16);
  }
  function selectionText() {
    const selection = window.getSelection();
    return selection && !host.contains(selection.anchorNode) ? selection.toString().trim() : '';
  }
  let returnScroll = { left: 0, top: 0 };
  function open() {
    if (!panel.hidden) return;
    returnFocus = document.activeElement;
    returnScroll = { left: window.scrollX, top: window.scrollY };
    capturedSelection = selectionText();
    host.hidden = false; panel.hidden = false;
    panel.showModal();
    panel.querySelector('[data-action=article]').focus({ preventScroll: true });
  }
  function close() {
    stop();
    if (panel.hidden) return;
    panel.close(); panel.hidden = true; host.hidden = true;
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    window.scrollTo({ ...returnScroll, behavior: 'instant' });
  }
  // Keep Escape inert inside editable controls, including the dialog's native cancel.
  panel.addEventListener('cancel', event => {
    event.preventDefault();
    if (!editable(root.activeElement)) close();
  });
  function extract() {
    // Never hide, move or rewrite publisher nodes. All destructive filtering is detached.
    const copy = document.body.cloneNode(true);
    // Video/application pages are not articles. Never invent a transcript from UI text.
    if (/(^|\.)youtube\.com$/.test(location.hostname) || location.hostname === 'youtu.be' || (!copy.querySelector('article') && copy.querySelector('video,ytd-watch-flexy'))) return { blocks: [], title: 'Select or paste text to read' };
    copy.querySelectorAll('#read-aloud-reader,script,style,noscript,nav,aside,footer,form,button,input,textarea,select,iframe,svg,[hidden],[aria-hidden="true"],[role=navigation],[role=banner],[role=contentinfo]').forEach(n => n.remove());
    for (const node of copy.querySelectorAll('*')) {
      const tokens = `${node.id} ${node.className}`;
      if (/(?:^|[\s_-])(?:ads?|advertisement|advertising|sponsored|promo|comments?|cookie-banner|social-share|related-posts|newsletter)(?:$|[\s_-])/i.test(tokens) || /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(node.getAttribute('style') || '')) node.remove();
    }
    if (prefs.skipCode) copy.querySelectorAll('pre,code').forEach(n => n.remove());
    if (prefs.skipCaptions) copy.querySelectorAll('figcaption').forEach(n => n.remove());
    const score = node => Array.from(node.querySelectorAll('p,li,h1,h2,h3')).reduce((n, p) => n + clean(p.textContent).length, 0);
    let candidates = Array.from(copy.querySelectorAll('article'));
    if (!candidates.length) candidates = Array.from(copy.querySelectorAll('main,[role=main]'));
    if (!candidates.length) candidates = Array.from(copy.querySelectorAll('section,div'));
    const target = candidates.sort((a, b) => score(b) - score(a))[0] || copy;
    const blocks = [];
    const blockTags = /^(P|H[1-6]|LI|PRE|FIGCAPTION|BLOCKQUOTE|TD|TH|DT|DD)$/;
    // Walk text in document order, flushing at structural boundaries. Nested list items
    // and <p> inside <li> are not duplicated; unwrapped prose is retained too.
    let text = '', kind = 'p';
    const flush = () => { const value = clean(text); if (value) blocks.push({ text: value, kind }); text = ''; };
    function walk(node) {
      if (node.nodeType === 3) { text += node.nodeValue; return; }
      if (node.nodeType !== 1) return;
      const block = blockTags.test(node.tagName) || /^(DIV|SECTION|ARTICLE|HEADER|UL|OL|TABLE|TR|BR)$/.test(node.tagName);
      if (block) { flush(); kind = blockTags.test(node.tagName) ? node.tagName.toLowerCase() : 'p'; }
      for (const child of node.childNodes) walk(child);
      if (block) { flush(); kind = 'p'; }
    }
    walk(target); flush();
    return { blocks, title: clean(target.querySelector('h1')?.textContent) || document.title || 'Article' };
  }
  function chunkText(text) {
    const sentences = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text), s => s.segment)
      : text.match(/[^.!?。！？]+[.!?。！？]*\s*|[.!?。！？]+/gu) || [text];
    const output = []; let current = '';
    for (let sentence of sentences) {
      if (current.length + sentence.length > 240 && current) { output.push(current.trim()); current = ''; }
      while (sentence.length > 240) {
        let cut = sentence.lastIndexOf(' ', 240);
        if (cut < 80) cut = 240;
        if (/[\uD800-\uDBFF]/.test(sentence[cut - 1])) cut--;
        output.push(sentence.slice(0, cut).trim()); sentence = sentence.slice(cut).trimStart();
      }
      current += sentence;
    }
    if (current.trim()) output.push(current.trim());
    return output.filter(Boolean);
  }
  function load(mode) {
    stop();
    let data;
    if (mode === 'article') data = extract();
    else {
      const text = mode === 'selection' ? selectionText() || capturedSelection : fields.manualText.value;
      if (!text.trim()) { status(mode === 'selection' ? 'Select some page text first.' : 'Paste some text first.'); return; }
      data = { title: mode === 'selection' ? 'Selected text' : 'Pasted text', blocks: text.split(/\n\s*\n|\r?\n/).map(text => ({ text: clean(text), kind: 'p' })) };
    }
    paragraphs = data.blocks.map(p => ({ ...p, text: clean(prefs.skipUrls ? p.text.replace(/https?:\/\/[^\s<>]+/gi, '') : p.text) })).filter(p => p.text);
    chunks = paragraphs.flatMap((p, paragraph) => chunkText(p.text).map(text => ({ text, paragraph })));
    index = 0; articleLanguage = document.documentElement.lang || 'en-US';
    fingerprint = hash(`${location.href}\n${paragraphs.map(p => p.text).join('\n')}`);
    if (prefs.rememberPosition) {
      const resume = readStore('readAloud.position', null);
      if (resume?.fingerprint === fingerprint && Number.isInteger(resume.paragraph)) {
        const position = chunks.findIndex(c => c.paragraph === resume.paragraph); if (position >= 0) index = position;
      }
    }
    title.textContent = data.title; source.textContent = `${mode} · ${location.origin}${location.pathname}`;
    content.replaceChildren();
    let list = null;
    paragraphs.forEach((p, i) => {
      const tag = /^(h[1-6]|p|li|pre|blockquote)$/.test(p.kind) ? p.kind : 'p';
      if (tag === 'li') {
        if (!list) { list = el('ul'); content.append(list); }
      } else list = null;
      const block = el(tag); (list || content).append(block);
      const node = button('paragraph', p.text, block);
      node.dataset.paragraph = String(i); node.dataset.kind = p.kind;
      node.setAttribute('aria-label', `Read paragraph ${i + 1}: ${p.text}`);
    });
    if (!chunks.length) manual.open = true;
    updateProgress(); status(chunks.length ? 'Ready. Review the extracted text, then press Play.' : 'No article text found. Select text on the page before opening, or paste text below. Video transcripts are not generated.');
  }
  function remember() {
    if (prefs.rememberPosition && fingerprint && chunks[index]) writeStore('readAloud.position', { fingerprint, paragraph: chunks[index].paragraph });
  }
  function updateProgress() {
    progress.max = Math.max(1, chunks.length); progress.value = index;
    const paragraph = chunks[index]?.paragraph;
    progressText.textContent = chunks.length ? `Paragraph ${paragraph === undefined ? paragraphs.length : paragraph + 1} of ${paragraphs.length} · ${Math.round(index / chunks.length * 100)}%` : 'No text loaded';
    for (const node of content.querySelectorAll('[data-paragraph]')) node.setAttribute('aria-current', String(Number(node.dataset.paragraph) === paragraph));
    const current = content.querySelector('[aria-current=true]');
    current?.scrollIntoView?.({ block: 'nearest', behavior: 'auto' });
    remember();
  }
  function cancelPlayback() {
    generation++; utterance = null; clearTimeout(watchdog); clearTimeout(sleepTimer); watchdog = sleepTimer = null;
    synth?.cancel();
  }
  function stop(message = 'Stopped.') { remember(); state = 'idle'; cancelPlayback(); status(message); }
  function fail(message) { state = 'error'; cancelPlayback(); status(message); }
  function armSleep() {
    clearTimeout(sleepTimer);
    const token = generation;
    if (prefs.sleepMinutes > 0) sleepTimer = setTimeout(() => { if (token === generation) stop('Sleep timer: stopped.'); }, prefs.sleepMinutes * 60000);
  }
  function armWatchdog(token) {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => { if (token === generation && state === 'playing') fail('Speech timed out. Try another voice or press Play to retry this paragraph.'); }, 45000);
  }
  function browserVoices() {
    const wanted = prefs.voice;
    voicesSelect.replaceChildren(); option(voicesSelect, '', 'Automatic (may use remote synthesis)');
    for (const voice of synth?.getVoices() || []) option(voicesSelect, voice.voiceURI, `${voice.name} · ${voice.lang} · ${voice.localService ? 'local' : 'remote'}`);
    if (wanted && !Array.from(voicesSelect.options).some(o => o.value === wanted)) option(voicesSelect, wanted, 'Saved voice (waiting / unavailable)');
    voicesSelect.value = wanted;
  }
  function language() { return (prefs.language || articleLanguage).trim() || 'en-US'; }
  function play() {
    if (state === 'playing') return;
    if (!chunks.length) { status('Load an article, selection or pasted text first.'); return; }
    if (state === 'paused') {
      state = 'playing'; status('Reading…');
      synth?.resume(); if (utterance) armWatchdog(generation); else speakNext(generation);
      return;
    }
    if (!synth || typeof SpeechSynthesisUtterance !== 'function') { status('Browser speech is unavailable. Try a supported browser with OS voices enabled.'); return; }
    cancelPlayback(); if (index >= chunks.length) index = 0;
    state = 'playing'; armSleep(); speakNext(generation);
  }
  function pause() {
    if (state !== 'playing') return;
    state = 'paused'; clearTimeout(watchdog);
    synth?.pause();
    status('Paused. Press Play to resume.');
  }
  function advance(token) {
    if (token !== generation) return;
    utterance = null; clearTimeout(watchdog); index++; updateProgress();
    if (index >= chunks.length) {
      if (prefs.rememberPosition) writeStore('readAloud.position', null);
      state = 'idle'; cancelPlayback(); status('Finished.'); return;
    }
    if (state === 'playing') speakNext(token);
  }
  function seek(paragraph) {
    const position = chunks.findIndex(c => c.paragraph === paragraph);
    if (position < 0) return;
    stop(); index = position; updateProgress(); play();
  }
  function speakNext(token) {
    if (token !== generation || state !== 'playing') return;
    updateProgress(); status(`Reading paragraph ${chunks[index].paragraph + 1} of ${paragraphs.length}…`);
    const available = synth.getVoices();
    if (prefs.voice && !available.some(v => v.voiceURI === prefs.voice)) { fail('Selected voice is unavailable or still loading. Choose Automatic or wait for voices.'); return; }
    const u = new SpeechSynthesisUtterance(chunks[index].text); utterance = u;
    u.rate = prefs.rate; u.pitch = prefs.pitch; u.volume = prefs.volume; u.lang = language();
    const wanted = u.lang.toLowerCase();
    const exact = available.filter(v => v.lang.toLowerCase() === wanted);
    const candidates = exact.length ? exact : available.filter(v => v.lang.toLowerCase().split('-')[0] === wanted.split('-')[0]);
    // Names are quality hints only, not evidence of local execution or naturalness.
    u.voice = available.find(v => v.voiceURI === prefs.voice) || candidates.find(v => /natural|neural/i.test(v.name)) || candidates[0] || null;
    u.onend = () => { if (token === generation && utterance === u) advance(token); };
    u.onerror = event => { if (token === generation && utterance === u) fail(`Speech error: ${event.error || 'unknown'}. Try another voice.`); };
    try {
      // cancel() clears the old queue, not its paused flag. Resume only when
      // starting requested playback, never from Stop or navigation cleanup.
      if (synth.paused) synth.resume();
      armWatchdog(token); synth.speak(u);
    } catch { fail('Browser could not start speech. Try another voice.'); }
  }
  root.addEventListener('change', event => {
    const node = event.target, name = node.name;
    if (!name || name === 'manualText') return;
    if (Object.hasOwn(defaults, name)) {
      prefs[name] = limits[name] ? bound(node.value, name) : typeof defaults[name] === 'boolean' ? node.checked : node.value.slice(0, 200);
      if (limits[name]) node.value = prefs[name];
      writeStore('readAloud.preferences', { ...prefs });
      if (name === 'rememberPosition' && !prefs.rememberPosition) writeStore('readAloud.position', null);
    }
    stop('Setting changed. Press Play to continue; reload text to apply skip options.');
  });
  root.addEventListener('click', event => {
    const target = event.target.closest('button[data-action]'); if (!target) return;
    const action = target.dataset.action;
    if (action === 'open') open(); else if (action === 'close') close();
    else if (['article', 'selection', 'manual'].includes(action)) load(action);
    else if (action === 'play') play(); else if (action === 'pause') pause(); else if (action === 'stop') stop();
    else if (action === 'paragraph') seek(Number(target.dataset.paragraph));
    else if (action === 'next') seek((chunks[index]?.paragraph ?? -1) + 1);
    else if (action === 'previous') seek(Math.max(0, (chunks[index]?.paragraph ?? paragraphs.length) - 1));
    else if (action === 'forget') {
      stop(); prefs.rememberPosition = false; fields.rememberPosition.checked = false;
      writeStore('readAloud.preferences', { ...prefs }); writeStore('readAloud.position', null);
      status('Saved position forgotten. Remember is now off.');
    }
  });
  function editable(node) { return node?.nodeType === 1 && (node.isContentEditable || node.closest('input,textarea,select,[contenteditable]:not([contenteditable=false])')); }
  document.addEventListener('keydown', event => {
    if (event.repeat || event.isComposing || editable(root.activeElement) || event.composedPath().some(editable)) return;
    if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); close(); return; }
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key.toLowerCase() === 'r') {
      event.preventDefault();
      if (state === 'playing' || state === 'paused') stop();
      else { open(); if (!chunks.length) load(selectionText() || capturedSelection ? 'selection' : 'article'); play(); }
    } else if (event.key === '.') { event.preventDefault(); if (state === 'playing') pause(); else if (state === 'paused') play(); }
  }, true);
  function navigation() {
    if (location.href === pageUrl) return;
    pageUrl = location.href; stop('Page changed. Load the new article.'); paragraphs = []; chunks = []; index = 0; fingerprint = ''; capturedSelection = '';
    content.replaceChildren(); title.textContent = 'Choose text to read'; source.textContent = ''; fields.manualText.value = ''; updateProgress();
  }
  // Polling catches isolated-world userscript managers where history wrappers do not
  // observe page-world pushState. Native navigation events stop sooner when available.
  const navigationTimer = setInterval(navigation, 500);
  window.addEventListener('popstate', navigation); window.addEventListener('hashchange', navigation);
  window.navigation?.addEventListener('navigate', () => stop('Navigation: stopped.'));
  window.addEventListener('pagehide', () => { stop(); capturedSelection = ''; });
  window.addEventListener('beforeunload', () => { stop(); clearInterval(navigationTimer); });
  synth?.addEventListener('voiceschanged', browserVoices); browserVoices(); updateProgress();
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Open Read Aloud', open);
    GM_registerMenuCommand('Read selection / article (Alt+R)', () => { open(); load(selectionText() || capturedSelection ? 'selection' : 'article'); play(); });
    GM_registerMenuCommand('Pause / resume (Alt+.)', () => { if (state === 'playing') pause(); else if (state === 'paused') play(); });
    GM_registerMenuCommand('Stop reading', () => stop());
  }
})();

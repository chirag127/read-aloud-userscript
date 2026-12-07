---
type: Architecture
description: How the single-file Read Aloud userscript is structured.
tags: [userscript, speech-synthesis, architecture]
generated: {by: claude-code, at: 2026-12-07}
---

# Architecture

- All runtime code is in `read-aloud.user.js`, one IIFE. No bundler and no runtime library.
- Grants: `GM_registerMenuCommand`, `GM_getValue`, `GM_setValue`. Runs at `document-idle`, top frame only (`@noframes`).
- Preferences live under the key `readAloud.preferences`. `defaults` and `limits` bound rate, pitch, volume and sleep minutes.
- UI is a full-viewport dialog inside a closed shadow root. It opens only from the manager menu or shortcuts (Alt+R, Alt+.).
- `extract()` walks a detached clone: article, then main, then scored blocks. It filters nav, ads and comments.
- `chunkText()` splits text into sentence-aware chunks of at most 240 UTF-16 code units.
- `speakNext()` drives `speechSynthesis` with a token to drop stale events. `armWatchdog()` stops stalled speech. `armSleep()` runs the sleep timer.
- `navigation()` polls the URL to stop playback on SPA changes.
- Optional resume stores a `hash()` fingerprint of URL plus text and a paragraph number.

## Tests

- `tests/read-aloud.test.mjs` runs the real script in JSDOM with a stateful speech mock and mocked GM APIs.
- `tests/browser-fixture.html` plus `tests/serve-fixture.mjs` give a manual loopback visual fixture.

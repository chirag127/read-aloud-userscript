# Changelog

## Unreleased

- Ignore an expired sleep callback from an earlier playback session, so it cannot stop newly started speech.

## 1.2.0 — 2026-12-05

- Remove the floating launcher. Open only from the userscript manager menu or existing editable-safe shortcuts; never automatically.
- Use a full-viewport modal reader with a readable article column, semantic headings, paragraphs and lists, and collapsed voice/settings controls.
- Closing stops speech, hides all reader UI and restores publisher focus and scroll.
- Reject YouTube/video-player extraction rather than reading recommendations and timestamps as an article; offer selection or pasted text instead. No transcript is generated.
- Preserve free browser speech and paused-engine playback fixes. Add menu, visibility, formatting, close/restore and video-fallback regressions.

## 1.1.0 — 2026-12-05

- Use only free browser/OS-provided speech. Remove the optional paid Azure provider, credential controls, direct network requests and cross-origin permissions.
- Prefer natural/neural name hints among exact-locale voices, then same-language voices. Preserve explicit voice choices and report unavailable saved voices without silent substitution.
- Explain that voice labels are hints, voice availability and quality vary by browser/OS, and remote/default voices may send text to the browser vendor. No API key or backend is required; offline or natural speech is not guaranteed.
- Fix paused speech remaining silently queued after paragraph seeking or Stop followed by Play: resume the synthesis engine before starting fresh speech, after canceling the old generation.
- Retain extraction, review, selection/paste, playback controls, highlighting, sleep, privacy/resume and navigation safeguards. Replace Azure-only tests with free-path and stateful playback regressions.

## 1.0.0 — 2026-12-05

- Replace basic speech controls with a reviewable, accessible reader panel for articles, selected text and pasted text.
- Extract on a detached clone, retaining headings and lists without temporarily changing the source page. Add configurable code, caption and URL skipping.
- Add asynchronous browser voice discovery, language override, local/remote disclosure, speed, pitch and volume controls.
- Add paragraph seeking, progress, highlighting, bounded Unicode-safe sentence chunks, guarded callbacks, sleep timer and optional content-matched paragraph resume.
- Add optional official Azure Speech REST voice discovery and synthesis. Cloud is off by default; consent and a tab-only key are required. Bound prebuffering, abort pending requests and release audio resources on stop.
- Stop playback on navigation; protect editable fields from shortcuts. Surface failures instead of silently skipping text.
- Add Node/JSDOM regression tests and a loopback-only browser fixture. Azure and audio boundaries are mocked; no real cloud requests or voice-quality certification.

## 0.1.0

- Initial browser-speech userscript with selection/article reading, pause, stop and rate presets.

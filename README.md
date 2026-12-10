# Read Aloud

Version **1.2.0**. A free, standalone userscript for reviewing and listening to articles, selections and pasted text using browser/OS-provided speech. No API key, subscription, paid speech provider, runtime server or extension backend is configured by this script.

[Install userscript](https://raw.githubusercontent.com/chirag127/read-aloud-userscript/main/read-aloud.user.js) · [Source / issues](https://github.com/chirag127/read-aloud-userscript) · [Catalog](https://chirag127.github.io/userscripts/)

## Install and use

Open the install link with Tampermonkey, Violentmonkey or ScriptCat installed. Accept the userscript permissions, then reload an ordinary HTTP(S) page. These managers have not all been live-tested for this release; see limitations below.

1. Choose **Open Read Aloud** from ScriptCat (or your userscript manager)'s menu. There is no floating button or persistent page UI. Opening is explicit and does not autoplay.
2. Choose **Load article**, **Load selection**, or expand **Paste text / manual fallback** and load your text.
3. Review the extracted text. Click **Play / resume**, or click any paragraph to start there.
4. Use **Pause**, **Stop**, **Previous paragraph** and **Next paragraph**. Progress and the highlighted paragraph follow playback.

| Shortcut | Action |
| --- | --- |
| Alt+R | Read selection/article, or stop active playback |
| Alt+. | Pause / resume |
| Escape | Close the panel and stop |

Shortcuts ignore editable fields, composed input and repeat events. Nothing is shown on publisher pages until you explicitly open the reader from the manager menu or a shortcut. The full-viewport modal reader has a readable article column, labeled controls, collapsed voice/settings, live status and responsive light/dark styling. Close stops playback, hides all reader UI and restores the original focus and page scroll. Native dialog focus containment keeps keyboard navigation inside the open reader.

## Included features

- Detached-clone extraction: prefers articles, then main regions, then scored content blocks. Preserves headings, paragraphs, lists, quotes and table-cell text without hiding or rewriting publisher content.
- Conservative navigation, advertising, promotional and comment filtering; reviewable title, source and extracted text. Code, captions and written URLs can be included or skipped. Reload the text after changing extraction options.
- Literal-text rendering: extracted or pasted HTML is never executed.
- Browser voice picker, asynchronously populated when voices arrive; voice language and local/remote labels; manual language override.
- Speed 0.5–2×, pitch 0.5–2, volume 0–1. Controls stop active playback so the next start uses the new settings.
- Sentence-aware, Unicode-safe chunks of at most 240 UTF-16 code units. Paragraph seeking, progress, stale-event protection and surfaced speech errors/timeouts.
- Sleep timer, 1–180 minutes (0 disables). Pausing does not suspend the timer. Stop, setting changes and seeking end the current timer; starting again starts a new one.
- Optional resume at the beginning of the last paragraph, matched to a fingerprint of the page URL and extracted text. Only the most recent position is stored, not a history. **Forget saved position** also turns remembering off.
- SPA URL changes stop playback and clear loaded text; regular navigation and page hiding stop playback too. URL polling supports isolated-world userscript managers, with up to a 500 ms detection delay.
- Automatic voice selection prefers exact locale, then the same language; within that group it prefers natural/neural name hints. Explicit voice choices are preserved, including while voices load.

## Free voices, quality and privacy

Speech uses only voices exposed through your browser's `speechSynthesis` API. This script needs no API key, configures no paid provider and makes no direct synthesis requests. Version 1.1.0 removes the optional Azure provider, credentials UI and cross-origin network permissions. There is no unofficial Edge endpoint, token scraping, proxy, backend or bundled speech model.

**Free does not guarantee natural, identical or offline speech.** Voice availability and pronunciation depend on the browser, operating system and installed language/voice packs. A browser's built-in reader may offer voices that it does not expose to userscripts. The script cannot install voices or unlock that reader's private voice list.

Automatic selection first uses an exact language tag match, then the same base language. Within that group, names containing **natural** or **neural** are preferred. These labels are hints, not proof of audio quality or local execution. With no matching voice, the browser chooses its default for the requested language; that fallback may vary. An explicit voice choice always wins. A missing saved voice stops playback with an explanation rather than silently substituting another voice.

Choose a language tag such as `en-US` or `hi-IN`, then try the available voices. If none suit you, enable a free voice/language pack offered by your OS, or try another supported browser and reload the page. Packs and natural voices are not available on every platform. No particular voice or audio quality is promised.

A voice marked **local** reports device-local synthesis through `localService`. **Remote** and **Automatic** voices may send text to a browser/voice vendor and may require connectivity. Those labels reflect browser metadata, not an independent privacy audit. Select an explicitly local voice when you want device-local synthesis.

Preferences are stored in your userscript manager's storage. Article text, pasted text and audio are **not persisted**. Optional resume stores only a noncryptographic content/URL fingerprint and paragraph number; this is not encryption. There is no telemetry. The closed shadow root isolates reader styling, not sensitive content from a hostile page or extension.

## Limits and troubleshooting

- This is a heuristic extractor, not Mozilla Readability. It uses no third-party runtime library. Unusual layouts, CSS-only hidden content, paywalls, PDFs, canvas text, closed shadow roots, iframes and unloaded content may not extract correctly. Review the text or use selection/paste; this does not bypass access controls.
- The browser/OS controls voice availability and pronunciation. If a saved voice is missing, wait for loading or choose Automatic. If speech stalls, the watchdog stops it rather than silently skipping text.
- Browser restrictions or unavailable voices may block speech. Errors are shown; press Play to retry or choose another available voice. Other page audio is not managed; the browser speech queue can be shared with page scripts.
- Paragraph-level progress is provided, not word-level timestamps or estimated duration. Audio export, OCR, translation and background reading across tabs are not included.
- A same-URL SPA content replacement is not automatically detected. Stop and reload the article when its content changes without a URL change.
- Tests cover DOM behavior and mocked boundaries, not live natural-voice audio quality or cross-manager sandbox differences.

## Development and tests

Requires Node.js and JSDOM 27.4.0. In the parent userscripts checkout, its existing JSDOM installation satisfies this dependency; no installation is needed there. A separate clone can install the declared development dependency normally.

```sh
npm test
npm run check
```

The Node/JSDOM suite executes the actual userscript and tests extraction, selection/paste safety, settings, voice loading and language-aware preference, playback state, seeking from pause, errors, sleep, resume, navigation and the free-only path without provider requests. Its stateful speech mock preserves the paused flag across cancellation to catch silent queued playback regressions. `tests/browser-fixture.html` is an optional local visual fixture with mocked speech and network blocked; serve the repository over loopback HTTP, then open that fixture. It does not make real synthesis requests.

## License

MIT; see [LICENSE](LICENSE). No third-party library is bundled.

<footer class="hire-me" aria-label="Hire me and contact links">
<h3>Hire me</h3>
<p><strong>Chirag Singhal</strong> — Software Engineer (Backend, Full-Stack &amp; Applied AI). 3+ years building Python, TypeScript, Go, React, and RAG/MCP systems, plus open tools at <a href="https://oriz.in" target="_blank" rel="noopener noreferrer">oriz.in</a>. Open to consulting, full-time roles, and collaborations.</p>
<p class="hire-me__links"><a href="mailto:hi@chirag127.com" class="hire-me__primary">Email: hi@chirag127.com</a> · <a href="mailto:chirag@oriz.in">chirag@oriz.in</a> · <a href="https://www.linkedin.com/in/chirag127/" target="_blank" rel="noopener noreferrer">LinkedIn</a> · <a href="https://github.com/chirag127" target="_blank" rel="noopener noreferrer">GitHub</a> · <a href="https://oriz.in" target="_blank" rel="noopener noreferrer">oriz.in</a> · <a href="https://x.com/singhal127" target="_blank" rel="noopener noreferrer">X</a> · <a href="https://www.youtube.com/@ChiragSinghal127" target="_blank" rel="noopener noreferrer">YouTube</a> · <a href="https://www.instagram.com/chiragsinghal127/" target="_blank" rel="noopener noreferrer">Instagram</a> · <a href="https://www.reddit.com/user/Far_Macaron_9910/" target="_blank" rel="noopener noreferrer">Reddit</a> · <a href="https://buymeacoffee.com/chirag127" target="_blank" rel="noopener noreferrer">Buy me a coffee</a></p>
</footer>

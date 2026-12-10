# Read Aloud userscript

A free, single-file userscript (`read-aloud.user.js`) that reads articles,
selections and pasted text aloud with the browser's `speechSynthesis` voices.
No API key, paid provider, backend or bundled library. MIT license.

This repo is a child of the userscripts collection
(`chirag127/userscripts`, path `scripts/read-aloud`). Commit and push here
first, then update the collection gitlink.

## Commands

Run from the repository root. Needs Node.js and jsdom 27.4.0 (the parent
userscripts checkout already has it; a separate clone runs `npm install`).
There is no build step and no CI workflow in this repo.

| Job | Command | Runs |
| --- | --- | --- |
| Test | `npm test` | `node --test tests/*.test.mjs` |
| Lint (syntax) | `npm run check` | `node --check read-aloud.user.js` |
| Visual fixture | `npm run fixture` | `node tests/serve-fixture.mjs` |

Healthy `npm test` output (verified 2026-12-10):

```text
✔ explicit keyboard shortcut opens reader and starts free playback (11.0221ms)
ℹ tests 28
ℹ pass 28
ℹ fail 0
```

Healthy `npm run check`: no error output, exit code 0.

Healthy `npm run fixture`: prints `Read Aloud fixture: http://127.0.0.1:43187/`
and serves `tests/browser-fixture.html` with network blocked. Stop with Ctrl+C.

## Constraints

- Free speech only. Do not add a paid provider, API key or network
  permission without the user's approval.
- No floating launcher or unsolicited page UI. The reader opens only from
  the userscript manager menu or the shortcuts Alt+R and Alt+.
- Closing the reader stops speech and restores the page, focus and scroll.
- Never persist article text, pasted text or audio. Resume stores only a
  fingerprint and a paragraph number.
- Render extracted HTML as literal text; never execute it.
- Keep the version in `read-aloud.user.js` metadata, `package.json`,
  `README.md` and `CHANGELOG.md` in step.
- Tests mock speech. They do not verify audible playback or voice quality.

## Knowledge

Architecture, commands and decisions live in [okf/index.md](okf/index.md)
(OKF v0.3).

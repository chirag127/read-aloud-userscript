---
type: Reference
description: Project commands from package.json with healthy output.
tags: [commands, testing]
generated: {by: claude-code, at: 2026-12-07}
---

# Commands

Run from the repository root. Needs Node.js and jsdom 27.4.0.

## npm test

Runs `node --test tests/*.test.mjs`. Verified 2026-12-07:

```text
✔ explicit keyboard shortcut opens reader and starts free playback (13.3352ms)
ℹ tests 28
ℹ pass 28
ℹ fail 0
```

## npm run check

Runs `node --check read-aloud.user.js`. Healthy output is no error and exit code 0. Verified 2026-12-07.

## npm run fixture

Runs `node tests/serve-fixture.mjs`. Healthy output (from source, not run):

```text
Read Aloud fixture: http://127.0.0.1:43187/
```

It serves the fixture with a CSP that blocks network (`connect-src 'none'`). Stop with Ctrl+C.

---
type: Reference
description: Design decisions evident in the Read Aloud code and README.
tags: [decisions, privacy]
generated: {by: claude-code, at: 2026-12-07}
---

# Decisions

- Free-only speech. Version 1.1.0 removed the optional Azure provider and cross-origin permissions. Only browser `speechSynthesis` voices are used.
- No persistent launcher. The reader opens only by explicit menu or shortcut and never autoplays.
- Article, pasted text and audio are not persisted. Resume stores only a noncryptographic fingerprint and paragraph number.
- A missing saved voice stops playback with a message instead of silently substituting.
- Heuristic extractor instead of Mozilla Readability, to avoid a third-party runtime library.
- Extracted HTML is rendered as literal text, never executed.

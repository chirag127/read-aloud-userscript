---
okf_version: "0.3"
title: read-aloud knowledge
description: Durable knowledge for the Read Aloud userscript (free browser speech reader).
---

# read-aloud knowledge

Repository-local durable knowledge lives in this plain Markdown bundle.

- Keep this index lean; link focused notes for verified facts, decisions, gotchas, and reproducible checks.
- Keep source context and uncertainty with each note; never store secrets or full transcripts.
- Preserve existing notes and link historical documentation rather than moving or deleting it.
- Auto-memory should contain only short pointers to this index and active context.
- Shared collection guidance lives in the parent repository [chirag127/userscripts](https://github.com/chirag127/userscripts).

## Topics

- [architecture](architecture.md): single-file userscript structure, extraction, chunking and playback.
- [commands](commands.md): test, syntax check and fixture server, with healthy output.
- [decisions](decisions.md): free-only speech, no launcher, no persisted text.

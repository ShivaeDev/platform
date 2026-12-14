---
"@shivaedev/test-story": patch
---

### Fixed

- A DOM story no longer stops at its test timeout, before its first step, when a document request left over from the story before fails while the window is being cleared. A common source is an app's browser trace export, which is retried after the story's host has stopped. A document request that fails, for example because its host refuses the connection, no longer leaves happy-dom's `waitUntilComplete` waiting forever.

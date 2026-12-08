---
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: `authSession` checks again at once when the page returns through `pageshow`, such as a back-forward cache restore. It now resumes on the same visible `online`, `visibilitychange` and `pageshow` events as `resumeSignal` from `@shivaedev/contract/resume.ts`, instead of listening for its own two.

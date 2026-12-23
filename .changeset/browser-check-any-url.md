---
"@shivaedev/browser-check": patch
---

### Changed

- `browser-check` no longer refuses a `--url` or `--page` that is a readable address but not HTTP(S). The browser opens it and reports what went wrong. An address that cannot be read is still refused.

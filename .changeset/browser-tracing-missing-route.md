---
"@shivaedev/react": patch
---

### Fixed

- `browserTracing` stops exporting for the page after the host answers its first export with 404, logging one warning that the host serves no browser trace route and that `browserTraces` must be enabled on the host. Before, Effect's exporter retried every minute, sending a request and logging a warning each time. Any other refusal still leaves Effect's exporter to back off and try again.

---
"@shivaedev/errors": patch
---

### Fixed

- Recording a trace no longer checks each attribute name against every operation of the app, one after the other. A request that writes a lot is answered faster, most of all under `pnpm dev`, where each span is recorded.

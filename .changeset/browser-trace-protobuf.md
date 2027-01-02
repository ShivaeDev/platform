---
"@shivaedev/server": patch
---

### Fixed

- Forward masked browser traces to the collector as OTLP protobuf so receivers that decode OTLP/JSON ids as base64 keep the page's trace and span ids intact.

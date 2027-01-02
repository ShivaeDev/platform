---
"@shivaedev/server": patch
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: The test collector's spans include `droppedAttributesCount`.

### Fixed

- `@shivaedev/server`: Forward masked browser traces to the collector as OTLP protobuf so receivers that decode OTLP/JSON ids as base64 keep the page's trace and span ids intact.

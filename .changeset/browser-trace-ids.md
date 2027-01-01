---
"@shivaedev/server": patch
---

### Fixed

- `@shivaedev/server`: A page's spans reach a collector that reads OTLP/JSON ids as base64, such as Railway's, with their trace and span ids. The browser trace route still takes the page's OTLP JSON export and masks it, and now forwards it as protobuf. An app changes nothing for it.

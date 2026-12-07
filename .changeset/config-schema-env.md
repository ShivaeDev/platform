---
"@shivaedev/server": patch
---

### Changed

- `@shivaedev/server`: a malformed `OTEL_EXPORTER_OTLP_PROTOCOL` or `OTEL_EXPORTER_OTLP_TRACES_PROTOCOL` now fails startup with a config error that names the variable and the accepted protocols, instead of echoing the rejected value.

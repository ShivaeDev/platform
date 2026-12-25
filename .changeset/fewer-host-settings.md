---
"@shivaedev/server": minor
---

### Breaking

- `MAX_BODY_SIZE` is no longer read. Pass `maxBodySize` to `webHost` instead; without it a body may be 1 MiB large, as before.
- `APP_NAME` is no longer read. The channel for live updates always takes its name from the name of the database, unless `config.changes.channel` names one.
- The variables for traces alone, `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`, `OTEL_EXPORTER_OTLP_TRACES_PROTOCOL` and `OTEL_EXPORTER_OTLP_TRACES_TIMEOUT`, are no longer read. Set `OTEL_EXPORTER_OTLP_ENDPOINT`, without `/v1/traces`, `OTEL_EXPORTER_OTLP_PROTOCOL` and `OTEL_EXPORTER_OTLP_TIMEOUT`. What Railway sets works as before.
- A service's name comes from `OTEL_SERVICE_NAME` alone, no longer from `service.name` in `OTEL_RESOURCE_ATTRIBUTES`. The other attributes there still arrive.

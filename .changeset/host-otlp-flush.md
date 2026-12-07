---
"@shivaedev/server": minor
"@shivaedev/test-story": minor
"@shivaedev/skills": patch
---

### Added

- `@shivaedev/server`: When `appHost` or `workerHost` exports traces to OTLP, the context it is built into carries the exporter's `OtlpExporter.Flusher`, so a test flushes the running host's spans instead of shortening `OTEL_BSP_SCHEDULE_DELAY` or closing the host.
- `@shivaedev/test-story`: `otlpReceiver()` returns `flushHost`, an Effect that flushes an application host's own OTLP exporter when provided the context the host was built into, `receiver.flushHost.pipe(Effect.provideContext(context))`, and returns once its exports reached the receiver. A context without an exporter fails with advice to set `OTEL_EXPORTER_OTLP_ENDPOINT`.

### Changed

- `@shivaedev/skills`: The story-testing skill names `receiver.flushHost` as the wait for telemetry a running application host exports.

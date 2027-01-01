# Traces and logs

For someone whose story is about what an app records: its spans, its log lines, or the telemetry it sends out.

## Spans inside the process

`yield* spanRecorder` from `@shivaedev/test-story/server/spanRecorder.ts` in `create` gives the kit a tracer and what it recorded. Run the engine with `Effect.withTracer(recorder.tracer)` or provide `recorder.layer`:

```ts
*create() {
	const recorder = yield* spanRecorder;
	const context = yield* Effect.context<never>().pipe(Effect.withTracer(recorder.tracer));
	const handler = HttpEffect.toWebHandlerWith(context)(Effect.succeed(HttpServerResponse.text("ok")));
	return { handler, recorder };
},
```

`paths()` lists each span as `parent > child`. `attributeValues()` lists every recorded attribute value, to show that a secret is not among them.

## Log lines

A host or worker from [test-kits](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#the-running-app) has recorded its own in `host.logs`. For another engine, `yield* logRecorder` from `@shivaedev/test-story/server/logRecorder.ts` works as above, and its `layer` replaces the default loggers. `untilLogged(matches, { name })` waits for a line, also one that came before the wait.

Effect drops debug lines before any logger sees them. A kit that reads them also provides `References.MinimumLogLevel`.

## Telemetry that an app exports

`yield* otlpReceiver()` from `@shivaedev/test-story/server/otlpReceiver.ts` listens where a real collector would. A whole host builds its own exporter: point its `OTEL_EXPORTER_OTLP_ENDPOINT` at `receiver.url`. A smaller engine builds Effect's `OtlpTracer.layer` with the `url` `${receiver.url}/v1/traces`.

Either one sends its spans only after a while, so the kit needs a verb that sends them now, with the context in which the host or the layer was built:

```ts
flushes: () => receiver.flushHost.pipe(Effect.provideContext(host.context)),
```

Finish the work before the flush, because a span that still runs is not exported.

- `exportsSecret(value)` looks through every export for the value, also where it is escaped or URL-encoded. A story that expects `false` also shows that a value without protection gives `true`, or it may have looked at nothing.
- `errors()` lists each failure with its operation, message, service and type.
- `untilSpan(matches, { name })` waits for an exported span.

To play a collector that fails, pass `status`: a number, or a function of the attempt that returns one.

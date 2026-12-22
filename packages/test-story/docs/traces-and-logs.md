# Traces and logs

For someone whose story is about what an app records: its spans, its log lines, or the telemetry it sends out. The recorders keep what their story recorded and stop when it ends.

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

- `names()` lists the spans, and `paths()` lists each as `parent > child`.
- `spansNamed(name)` says in words where each span hangs, such as `a root span, ended` or `under "handle request", still open`.
- `attributeValues()` lists every recorded attribute value, to show that a secret is not among them.
- `whenSpanEnds(matches)` waits for the end of a span that has started. A span has its final attributes and status only then.
- `spans` holds the native spans for a readout of your own.

A host that `create` or an `after` hook starts does not hang below a span that `around` puts around the story, so a request without trace headers starts its own trace, as in production.

## Log lines

`yield* logRecorder` from `@shivaedev/test-story/server/logRecorder.ts` works the same way. Provide its `layer` to the engine; it replaces the default loggers. `messages()` reads what was logged, `logs` also holds each line's level, cause, annotations and span, and `untilLogged(matches, { name })` waits for a line, also one that came before the wait.

Effect drops debug lines before any logger sees them. A kit that reads them also provides `References.MinimumLogLevel`.

## Telemetry that an app exports

`yield* otlpReceiver()` from `@shivaedev/test-story/server/otlpReceiver.ts` listens where a real collector would. It reads JSON and protobuf.

**A whole host** builds its own exporter. Point its `OTEL_EXPORTER_OTLP_ENDPOINT` at `receiver.url`, and give the kit a verb that sends what is buffered, with the context in which the host was built:

```ts
flushes: () => receiver.flushHost.pipe(Effect.provideContext(context)),
```

**A smaller engine** gets its tracing from the receiver, and `receiver.flush` sends it:

```ts
const receiver = yield* otlpReceiver();
const tracing = receiver.tracerLayer({ resource: { serviceName: "documents" } }).pipe(
	Layer.provide(OtlpSerialization.layerJson),
	Layer.provide(FetchHttpClient.layer),
);
const context = yield* Layer.build(tracing);
```

Finish the work before the flush, because a span that still runs is not exported.

```ts
app.it("exports a leaked credential and omits a redacted credential", [], function* ({ tracesSecret, flush, exportsSecret }) {
	yield* tracesSecret("redacted credential", true);
	yield* tracesSecret("leaked credential", false);
	yield* flush();

	yield* outcomes([
		["redacted credential exported", () => exportsSecret("redacted credential"), false],
		["leaked credential exported", () => exportsSecret("leaked credential"), true],
	]);
});
```

- `exportsSecret(value)` looks through every export for the value, also where it is escaped or URL-encoded. It does not look at the transport's headers.
- `queries()` lists the SQL that was traced.
- `errors()` lists each failure once, with its operation, message, service and type.
- `untilSpan(matches, { name })` waits for an exported span.
- `spans` and `requests` hold the decoded spans and the raw requests.

To play a collector that fails, pass `status`: a number, or a function of the attempt that returns one. A function that returns `undefined` never answers, and `answer: null` sends headers and then nothing.

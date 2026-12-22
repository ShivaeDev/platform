import { Config, Effect, Schema } from "effect";

const endpointUrl = Schema.URL.check(
	Schema.makeFilter((url) => url.protocol === "http:" || url.protocol === "https:", { expected: "an http or https URL" }),
);

export const otlpTracesEndpoint = Effect.gen(function* () {
	const traces = yield* Config.schema(endpointUrl, "OTEL_EXPORTER_OTLP_TRACES_ENDPOINT").pipe(Config.withDefault(undefined));
	return (
		traces
		?? (yield* Config.schema(endpointUrl, "OTEL_EXPORTER_OTLP_ENDPOINT").pipe(
			Config.map((url) => {
				url.pathname = `${url.pathname.replace(/\/$/u, "")}/v1/traces`;
				return url;
			}),
			Config.withDefault(undefined),
		))
	);
});
export const otlpHeaders = Config.Record(Schema.String, Schema.StringFromUriComponent, "OTEL_EXPORTER_OTLP_HEADERS").pipe(Config.withDefault({}));
export const otlpRequestTimeout = Config.Int("OTEL_EXPORTER_OTLP_TRACES_TIMEOUT").pipe(
	Config.orElse(() => Config.Int("OTEL_EXPORTER_OTLP_TIMEOUT")),
	Config.withDefault(10_000),
);

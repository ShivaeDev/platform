import { Config, ConfigProvider, Context, Effect, Layer, References, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import { OtlpSerialization, OtlpTracer } from "effect/observability";
import { redactingDiagnostics } from "#adapters/redactingDiagnostics.ts";
import { traceDiagnostics } from "#adapters/traceDiagnostics.ts";
import { localTracing } from "#localTracing.ts";
import { otlpHeaders, otlpRequestTimeout, otlpTracesEndpoint } from "#otlpExportConfig.ts";
import { otlpHttpClient } from "#otlpHttpClient.ts";
import { RedactionPolicy } from "#RedactionPolicy.ts";
import { redactingTracer } from "#redactingTracer.ts";
import { safeOtlpSerialization } from "#safeOtlpSerialization.ts";

export const otlpTracing: Layer.Layer<never, Config.ConfigError> = Layer.effectContext(
	Effect.gen(function* () {
		const endpoint = yield* otlpTracesEndpoint;
		if (endpoint === undefined) {
			const mode = yield* Config.String("NODE_ENV").pipe(Config.withDefault("production"));
			if (mode === "development") {
				const path = yield* Config.String("PLATFORM_TRACE_STORE").pipe(Config.withDefault(undefined));
				const indexed = yield* Config.String("PLATFORM_TRACE_INDEXED_ATTRIBUTES").pipe(Config.withDefault(""));
				return yield* Layer.build(
					localTracing({
						indexedAttributes: indexed
							.split(",")
							.map((key) => key.trim())
							.filter(Boolean),
						...(path === undefined ? {} : { path }),
					}).pipe(
						// The tracer is built around the host, outside the crypto services the host provides.
						Layer.provide(SecureRandom.layerWebCrypto),
					),
				).pipe(
					Effect.mapError((cause) => new Config.ConfigError(new ConfigProvider.SourceError({ cause, message: "Cannot open local trace store" }))),
				);
			}
			return Context.empty();
		}
		const configuredProtocol = yield* Config.String("OTEL_EXPORTER_OTLP_TRACES_PROTOCOL").pipe(
			Config.orElse(() => Config.String("OTEL_EXPORTER_OTLP_PROTOCOL")),
			Config.withDefault("http/protobuf"),
		);
		const protocol = yield* Schema.decodeUnknownEffect(Schema.Literals(["http/protobuf", "http/json"]), { reportInput: true })(
			configuredProtocol,
		).pipe(Effect.mapError((cause) => new Config.ConfigError(cause)));
		const attributes: Record<string, string> = yield* Config.Record(
			Schema.StringFromUriComponent,
			Schema.StringFromUriComponent,
			"OTEL_RESOURCE_ATTRIBUTES",
		).pipe(Config.withDefault({}));
		const serviceName = yield* Config.String("OTEL_SERVICE_NAME").pipe(Config.withDefault(attributes["service.name"] ?? "unknown_service"));
		const serviceVersion = yield* Config.String("OTEL_SERVICE_VERSION").pipe(Config.withDefault(undefined));
		const headers = yield* otlpHeaders;
		const requestTimeout = yield* otlpRequestTimeout;
		const exportInterval = yield* Config.Int("OTEL_BSP_SCHEDULE_DELAY").pipe(Config.withDefault(5000));
		const maxBatchSize = yield* Config.Int("OTEL_BSP_MAX_EXPORT_BATCH_SIZE").pipe(Config.withDefault(1000));
		const exportTimeout = yield* Config.Int("OTEL_BSP_EXPORT_TIMEOUT").pipe(Config.withDefault(3000));
		const tracer = OtlpTracer.layer({
			exportInterval,
			headers,
			maxBatchSize,
			resource: { attributes, serviceName, serviceVersion },
			shutdownTimeout: Math.min(exportTimeout, requestTimeout),
			url: endpoint.toString(),
		}).pipe(
			// Effect 4.2 warns with the unredacted cause whenever an export fails; otlpHttpClient already warns once, redacted.
			Layer.provide(Layer.succeed(References.MinimumLogLevel, "Error")),
			Layer.provide(
				safeOtlpSerialization.pipe(Layer.provide(protocol === "http/protobuf" ? OtlpSerialization.layerProtobuf : OtlpSerialization.layerJson)),
			),
			Layer.provide(otlpHttpClient(requestTimeout)),
		);
		const sensitive = yield* RedactionPolicy;
		return yield* Layer.build(
			redactingDiagnostics(sensitive).pipe(
				Layer.provideMerge(traceDiagnostics),
				Layer.provideMerge(redactingTracer(sensitive).pipe(Layer.provideMerge(tracer))),
			),
		);
	}),
);

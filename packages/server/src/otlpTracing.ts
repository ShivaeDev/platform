import { Config, ConfigProvider, Context, Effect, Layer, References, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import { OtlpSerialization, OtlpTracer } from "effect/observability";
import { runtimeMode } from "@shivaedev/environment/deployment.ts";
import { traceDiagnostics } from "#adapters/traceDiagnostics.ts";
import { localTracing } from "#localTracing.ts";
import { otlpHeaders, otlpRequestTimeout, otlpTracesEndpoint } from "#otlpExportConfig.ts";
import { otlpHttpClient } from "#otlpHttpClient.ts";
import { RedactionPolicy } from "#RedactionPolicy.ts";
import { redactingTracer } from "#redactingTracer.ts";
import { safeOtlpSerialization } from "#safeOtlpSerialization.ts";

const OtlpProtocol = Schema.Literals(["http/protobuf", "http/json"]);

export const otlpTracing: Layer.Layer<never, Config.ConfigError> = Layer.effectContext(
	Effect.gen(function* () {
		const endpoint = yield* otlpTracesEndpoint;
		if (endpoint === undefined) {
			if ((yield* runtimeMode) === "development") {
				return yield* Layer.build(
					localTracing().pipe(
						// The tracer is built around the host, outside the crypto services the host provides.
						Layer.provide(SecureRandom.layerWebCrypto),
					),
				).pipe(
					Effect.mapError((cause) => new Config.ConfigError(new ConfigProvider.SourceError({ cause, message: "Cannot open local trace store" }))),
				);
			}
			return Context.empty();
		}
		const protocol = yield* Config.schema(OtlpProtocol, "OTEL_EXPORTER_OTLP_PROTOCOL").pipe(Config.withDefault("http/protobuf"));
		const serviceName = yield* Config.String("OTEL_SERVICE_NAME").pipe(Config.withDefault("unknown_service"));
		const headers = yield* otlpHeaders;
		const requestTimeout = yield* otlpRequestTimeout;
		const exportInterval = yield* Config.Int("OTEL_BSP_SCHEDULE_DELAY").pipe(Config.withDefault(5000));
		const maxBatchSize = yield* Config.Int("OTEL_BSP_MAX_EXPORT_BATCH_SIZE").pipe(Config.withDefault(1000));
		const exportTimeout = yield* Config.Int("OTEL_BSP_EXPORT_TIMEOUT").pipe(Config.withDefault(3000));
		const tracer = OtlpTracer.layer({
			exportInterval,
			headers,
			maxBatchSize,
			resource: { serviceName },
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
		return yield* Layer.build(traceDiagnostics.pipe(Layer.provideMerge(redactingTracer(yield* RedactionPolicy).pipe(Layer.provideMerge(tracer)))));
	}),
);

import { Context, Effect, Layer } from "effect";
import { OtlpExporter } from "effect/observability";
import { unfitAnswerLog } from "#adapters/unfitAnswerLog.ts";
import { type HostModels, hostModels } from "#HostModels.ts";
import { hostCrypto } from "#hostCrypto.ts";
import { type HostSensitivePolicy, hostSensitiveKeys } from "#hostSensitiveKeys.ts";
import { otlpTracing } from "#otlpTracing.ts";
import { RedactionPolicy } from "#RedactionPolicy.ts";
import { redactingDiagnostics } from "#redactingDiagnostics.ts";
import { statementTracer } from "#statementTracer.ts";
import { wrongSetting } from "#WrongSetting.ts";

export type HostGiven = Layer.Success<typeof hostCrypto> | HostModels;

// A host exports to OTLP only when an endpoint is configured, so its context carries the exporter's flusher without declaring it.
const exportFlusher = Layer.effectContext(Effect.map(Effect.context<never>(), Context.pick(OtlpExporter.Flusher)));

// Every process is built inside one policy, so each log, error report and exported span masks the same names, including the fields its
// repositories' models declare. The preflight comes before the tracing, which may read a setting that it provides.
export function redactedHost<A, E, R, TStarted, TRefusal, TNeeds>(
	sensitiveKeys: readonly string[] | undefined,
	preflight: Layer.Layer<TStarted, TRefusal, TNeeds>,
	host: (sensitive: HostSensitivePolicy) => Layer.Layer<A, E, R>,
) {
	return Layer.unwrap(
		Effect.map(hostSensitiveKeys(sensitiveKeys ?? []), (sensitive) =>
			host(sensitive).pipe(
				Layer.merge(exportFlusher),
				Layer.provide(Layer.provideMerge(unfitAnswerLog, redactingDiagnostics(sensitive))),
				Layer.provide(statementTracer),
				Layer.provide(otlpTracing),
				Layer.provide(Layer.succeed(RedactionPolicy, sensitive)),
				Layer.provideMerge(Layer.provide(preflight, redactingDiagnostics(sensitive))),
			),
		),
	).pipe(
		Layer.catch((error) => Layer.effectDiscard(Effect.fail(wrongSetting(error)))),
		Layer.provide(Layer.merge(hostCrypto, hostModels())),
	);
}

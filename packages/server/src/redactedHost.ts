import { Context, Effect, Layer } from "effect";
import { OtlpExporter } from "effect/observability";
import type { Rpc, RpcGroup } from "effect/rpc";
import { unfitAnswerLog } from "#adapters/unfitAnswerLog.ts";
import { hostSensitiveKeys } from "#hostSensitiveKeys.ts";
import { otlpTracing } from "#otlpTracing.ts";
import { RedactionPolicy } from "#RedactionPolicy.ts";
import { readableSettings } from "#readableSettings.ts";
import { redactingDiagnostics } from "#redactingDiagnostics.ts";
import { statementTracer } from "#statementTracer.ts";

export type HostSensitivePolicy = Effect.Success<ReturnType<typeof hostSensitiveKeys>>;

// A host exports to OTLP only when an endpoint is configured, so its context carries the exporter's flusher without declaring it.
const exportFlusher = Layer.effectContext(Effect.map(Effect.context<never>(), Context.pick(OtlpExporter.Flusher)));

// Both hosts build their process inside one policy, so every log, error report and exported span masks the same names, including the fields their repositories' models declare.
export function redactedHost<TRpcs extends Rpc.Any, A, E, R>(
	options: { readonly group?: RpcGroup.RpcGroup<TRpcs>; readonly config?: { readonly sensitiveKeys?: readonly string[] } },
	host: (sensitive: HostSensitivePolicy) => Layer.Layer<A, E, R>,
) {
	return Layer.unwrap(
		Effect.map(hostSensitiveKeys(options), (sensitive) =>
			host(sensitive).pipe(
				Layer.merge(exportFlusher),
				Layer.provide(Layer.provideMerge(unfitAnswerLog, redactingDiagnostics(sensitive))),
				Layer.provide(statementTracer),
				Layer.provide(otlpTracing),
				Layer.provide(Layer.succeed(RedactionPolicy, sensitive)),
				readableSettings,
			),
		),
	);
}

import { Cause, Effect, ErrorReporter, Exit, Layer, Option, Predicate, Random } from "effect";
import { Headers } from "effect/http";
import { redact } from "@shivaedev/errors/redact.ts";
import { redactCause, redactDiagnosticCause } from "@shivaedev/errors/redactCause.ts";
import { isSensitiveKey, REDACTED, redactText, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { RequestId } from "#identity.ts";
import { RequestTracing } from "#middleware.ts";
import { callerLogged } from "#server/callerLogged.ts";
export interface RequestTracingOptions {
	readonly sensitive?: SensitiveKey;
}
const ACCEPTED_REQUEST_ID = /^[A-Za-z0-9._:-]{1,128}$/u;
function hex(byte: number): string {
	return byte.toString(16).padStart(2, "0");
}
const generateRequestId = Effect.map(Effect.all(Array.from({ length: 16 }, () => Random.nextIntBetween(0, 255))), (bytes) => bytes.map(hex).join(""));
function requestIdOf(headers: Headers.Headers, header: string): Effect.Effect<string> {
	return Option.match(
		Option.filter(Headers.get(headers, header), (value) => ACCEPTED_REQUEST_ID.test(value)),
		{
			onNone: () => generateRequestId,
			onSome: Effect.succeed,
		},
	);
}
function failureTag(cause: Cause.Cause<unknown>, sensitive: SensitiveKey = isSensitiveKey): string {
	return Option.match(Cause.findErrorOption(cause), {
		onNone: () => "unknown",
		onSome: (error) => {
			if (!(Predicate.hasProperty(error, "_tag") && Predicate.isString(error._tag))) {
				return "unknown";
			}
			return sensitive("_tag") ? REDACTED : redactText(error._tag, sensitive);
		},
	});
}
// A policy that names rpc.payload itself keeps the payload out whole, since its fields repeat what the visitor typed.
function redactedPayload(payload: unknown, sensitive: SensitiveKey | undefined) {
	return payload !== undefined && sensitive?.("rpc.payload") === true ? REDACTED : redact(payload, sensitive);
}
function brokenBy(cause: Cause.Cause<unknown>): Option.Option<Cause.Cause<unknown>> {
	const carried = Option.flatMap(Cause.findErrorOption(cause), (error) =>
		ErrorReporter.isIgnored(error) && Predicate.hasProperty(error, "cause") && Cause.isCause(error.cause) ? Option.some(error.cause) : Option.none(),
	);
	return Option.orElse(carried, () => (Cause.hasDies(cause) ? Option.some(cause) : Option.none()));
}
function logFailure(cause: Cause.Cause<unknown>, payload: unknown, sensitive: SensitiveKey | undefined): Effect.Effect<void> {
	return Effect.annotateLogs(failureLine(cause, sensitive), { "rpc.payload": redactedPayload(payload, sensitive) });
}
function failureLine(cause: Cause.Cause<unknown>, sensitive: SensitiveKey | undefined): Effect.Effect<void> {
	if (Cause.hasInterruptsOnly(cause)) {
		return Effect.andThen(Effect.annotateCurrentSpan("rpc.interrupted", true), Effect.logDebug("RPC interrupted"));
	}
	// A native RPC server composed without the host logs through unmasked loggers, and this layer's sensitive option is its only mask.
	return Option.match(brokenBy(cause), {
		onNone: () => Effect.annotateLogs(Effect.logInfo("RPC failure"), { "rpc.failure": failureTag(cause, sensitive) }),
		onSome: (broken) => Effect.logError("RPC defect", redactDiagnosticCause(broken, sensitive)),
	});
}
export function requestTracingLayer(options: RequestTracingOptions = {}): Layer.Layer<RequestTracing> {
	return Layer.succeed(RequestTracing, (effect, { headers, payload, rpc }) =>
		Effect.gen(function* () {
			const requestId = yield* requestIdOf(headers, "x-request-id");
			yield* Effect.annotateCurrentSpan({ "request.id": requestId, "rpc.method": rpc._tag });

			return yield* effect.pipe(
				Effect.catchCauseIf(Cause.hasDies, (cause) => Effect.failCause(redactCause(cause, options.sensitive))),
				Effect.onExit((exit) => (Exit.isFailure(exit) ? callerLogged(logFailure(exit.cause, payload, options.sensitive)) : Effect.void)),
				Effect.provideService(RequestId, requestId),
				Effect.annotateLogs({ requestId, "rpc.method": rpc._tag }),
				Effect.withLogSpan("rpc.duration"),
			);
		}),
	);
}

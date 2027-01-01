import { Context, Effect } from "effect";
import { Rpc, type RpcGroup, RpcSchema } from "effect/rpc";
import { GeneratedSuccess } from "#GeneratedSuccess.ts";
import { SensitiveFieldConflict, schemaFieldKeys, validateFieldScope } from "#schemaFieldScope.ts";
import { maskedValue } from "#schemaSensitiveAst.ts";
import { isSensitiveKey, REDACTED } from "#sensitive.ts";
import { wireRedactor } from "#wireRedactor.ts";

const compilePolicy = Effect.fnUntraced(function* (rpc: Rpc.AnyWithProps, extra: readonly string[]) {
	const Errors = Rpc.exitSchema(rpc).error;
	const streamed = RpcSchema.isStreamSchema(rpc.successSchema);
	const success = { ast: streamed ? rpc.successSchema.success.ast : rpc.successSchema.ast, name: `${rpc._tag}.success` };
	// A generated success restates its fields without annotations, so only the names it marks count; a stream's elements count the same way, so adding them refuses no group that registers without them.
	const checked = !(streamed || Context.get(rpc.annotations, GeneratedSuccess));
	const schemas = [
		{ ast: rpc.payloadSchema.ast, name: `${rpc._tag}.payload` },
		...(checked ? [success] : []),
		{ ast: rpc.errorSchema.ast, name: `${rpc._tag}.error` },
		{ ast: rpc.defectSchema.ast, name: `${rpc._tag}.defect` },
		...[...rpc.middlewares].map((middleware, index) => ({ ast: middleware.error.ast, name: `${rpc._tag}.middleware[${index}].error` })),
		{ ast: Errors.ast, name: `${rpc._tag}.exit.error` },
	];
	yield* validateFieldScope(schemas, extra);
	const keys = new Set([...schemas, ...(checked ? [] : [success])].flatMap(({ ast }) => [...schemaFieldKeys(ast, extra)]));
	function sensitive(key: string) {
		return keys.has(key) || isSensitiveKey(key);
	}
	const fail = yield* wireRedactor(Errors.ast, `${rpc._tag}.error`, sensitive, keys);
	const die = yield* wireRedactor(rpc.defectSchema.ast, `${rpc._tag}.defect`, sensitive, keys);
	return Object.assign(sensitive, {
		die: maskedValue(rpc.defectSchema.ast, keys),
		fail: maskedValue(Errors.ast, keys),
		keys,
		redactFailure: (reason: "Fail" | "Die", value: unknown) => (reason === "Fail" ? fail(value) : die(value)),
	});
});
type Policy = Effect.Success<ReturnType<typeof compilePolicy>>;

// A test worker builds a host for every story from the same operations, so each host after the first would scan the same schemas again.
const compiled = new WeakMap<Rpc.AnyWithProps, Map<string, Policy>>();

const rpcSensitiveKeys = Effect.fnUntraced(function* (rpc: Rpc.AnyWithProps, extra: readonly string[], names: string) {
	const known = compiled.get(rpc) ?? new Map<string, Policy>();
	compiled.set(rpc, known);
	const policy = known.get(names) ?? (yield* compilePolicy(rpc, extra));
	known.set(names, policy);
	return policy;
});

export const schemaSensitiveKeys = Effect.fnUntraced(function* <R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>, extra: readonly string[] = []) {
	const policies = new Map<string, Policy>();
	const conflicts: SensitiveFieldConflict["conflicts"][number][] = [];
	const names = JSON.stringify(extra);
	for (const rpc of group.requests.values()) {
		if (!Rpc.isRpc(rpc)) {
			continue;
		}
		const policy = yield* rpcSensitiveKeys(rpc, extra, names).pipe(
			Effect.catchTag("SensitiveFieldConflict", (error) => {
				conflicts.push(...error.conflicts);
				return Effect.void;
			}),
		);
		if (policy !== undefined) {
			policies.set(rpc._tag, policy);
		}
	}
	if (conflicts.length > 0) {
		return yield* new SensitiveFieldConflict({ conflicts });
	}
	const keys = new Set([...extra, ...[...policies.values()].flatMap((policy) => [...policy.keys])]);
	function sensitive(key: string) {
		return keys.has(key) || isSensitiveKey(key);
	}
	return Object.assign(sensitive, {
		forRpc: (tag: string | undefined) => (tag === undefined ? sensitive : (policies.get(tag) ?? sensitive)),
		maskFailure: (tag: string | undefined, reason: "Fail" | "Die") =>
			[...policies].some(([method, policy]) => (tag === undefined || tag === method) && (reason === "Fail" ? policy.fail : policy.die)),
		redactFailure: (tag: string | undefined, reason: "Fail" | "Die", value: unknown) => {
			const policy = policies.get(tag ?? "");
			return policy === undefined ? REDACTED : policy.redactFailure(reason, value);
		},
	});
});

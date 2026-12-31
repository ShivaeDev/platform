import { Effect } from "effect";
import { RpcGroup } from "effect/rpc";
import { schemaSensitiveKeys } from "@shivaedev/errors/schemaSensitiveKeys.ts";
import { HostModels } from "#HostModels.ts";
import { hostRpcs } from "#hostRpcs.ts";

export type HostSensitivePolicy = Effect.Success<ReturnType<typeof hostSensitiveKeys>>;

// A host logs from its first step on, before it knows the calls it serves and the models of its repositories, so its policy grows while it starts.
export const hostSensitiveKeys = Effect.fnUntraced(function* (configured: readonly string[]) {
	const { fieldNames } = yield* HostModels;
	let served: RpcGroup.Any = RpcGroup.make();
	function compile(names: readonly string[]) {
		return schemaSensitiveKeys(RpcGroup.make().merge(hostRpcs, served), names);
	}
	let current = yield* compile(configured);
	function sensitive(key: string) {
		return fieldNames.has(key) || current(key);
	}
	const recompiled = Effect.fnUntraced(function* (names: readonly string[]) {
		current = yield* compile(names);
	});
	return Object.assign(sensitive, {
		complete: Effect.suspend(() => recompiled([...configured, ...fieldNames])),
		forRpc: (tag: string | undefined) => {
			const forTag = current.forRpc(tag);
			return (key: string) => fieldNames.has(key) || forTag(key);
		},
		maskFailure: (tag: string | undefined, reason: "Fail" | "Die") => current.maskFailure(tag, reason),
		redactFailure: (tag: string | undefined, reason: "Fail" | "Die", value: unknown) => current.redactFailure(tag, reason, value),
		// The names of models only widen what is masked, so a conflict between two schemas is found here, without them.
		serve: (group: RpcGroup.Any) =>
			Effect.suspend(() => {
				served = group;
				return recompiled(configured);
			}),
	});
});

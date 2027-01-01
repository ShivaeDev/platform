import { Effect, Layer } from "effect";
import type { Rpc, RpcGroup } from "effect/rpc";
import { commandGuardLayer, guardCommands } from "@shivaedev/contract/CommandGuard.ts";
import { encodedAnswers } from "@shivaedev/contract/encodedAnswers.ts";
import { prependMiddleware } from "@shivaedev/contract/prependMiddleware.ts";
import { ReadPolicyGuard, readPolicyGuardLayer } from "@shivaedev/contract/ReadPolicyGuard.ts";
import { hostRpcs } from "#hostRpcs.ts";
import { countOperations, OperationCounter } from "#OperationCounter.ts";
import { publishCommand } from "#publishCommand.ts";

export const servedGroup = Effect.fnUntraced(function* <R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>, websocket: boolean) {
	const reads = yield* prependMiddleware(encodedAnswers(group), ReadPolicyGuard.key);
	// Behind the guards, so a call that was refused is not counted.
	const counted = yield* countOperations(reads);
	return {
		group: yield* guardCommands(counted.merge(hostRpcs)),
		guards: Layer.mergeAll(readPolicyGuardLayer({ websocket }), commandGuardLayer(publishCommand), OperationCounter.layer),
	};
});

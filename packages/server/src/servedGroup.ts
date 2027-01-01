import { Layer } from "effect";
import type { Rpc, RpcGroup, RpcMiddleware } from "effect/rpc";
import { CommandGuard, commandGuardLayer } from "@shivaedev/contract/CommandGuard.ts";
import { encodedAnswers } from "@shivaedev/contract/encodedAnswers.ts";
import { ReadPolicyGuard, readPolicyGuardLayer } from "@shivaedev/contract/ReadPolicyGuard.ts";
import { rebuildGroup } from "@shivaedev/contract/rebuildGroup.ts";
import { hostRpcs } from "#hostRpcs.ts";
import { OperationCounter } from "#OperationCounter.ts";
import { publishCommand } from "#publishCommand.ts";

// Native middleware runs in reverse order, so identity supplies the viewer before a guard runs, and a call that a guard refused is not counted.
// Each rebuild makes every operation anew, and a test starts a host for each story, so all of it happens in one.
export function servedGroup<R extends Rpc.Any>(group: RpcGroup.RpcGroup<R>, outermost: readonly RpcMiddleware.AnyService[] = []) {
	const operations = rebuildGroup(encodedAnswers(group), (own) => {
		const inner = own.filter((middleware) => !outermost.includes(middleware));
		const guards = inner.filter(({ key }) => key === ReadPolicyGuard.key);
		return [CommandGuard, OperationCounter, ...guards, ...inner.filter((middleware) => !guards.includes(middleware)), ...outermost];
	});
	return operations.merge(rebuildGroup(hostRpcs, (own) => [CommandGuard, ...own, ...outermost]));
}

export function servedGuards(websocket: boolean) {
	return Layer.mergeAll(readPolicyGuardLayer({ websocket }), commandGuardLayer(publishCommand), OperationCounter.layer);
}

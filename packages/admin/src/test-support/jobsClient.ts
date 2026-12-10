import { Effect, type Layer } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as Reactivity from "effect/reactivity/Reactivity";
import type { RpcClient } from "effect/rpc";
import { clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { screenSync } from "@shivaedev/contract/screenSync.ts";
import type { JobsPageWithRetry } from "#jobs/PageWithRetry.ts";
import { clientRuntime } from "#test/clientRuntime.ts";

export const jobsClient = Effect.fnUntraced(function* (page: typeof JobsPageWithRetry, protocol: Layer.Layer<RpcClient.Protocol>) {
	const runtime = yield* clientRuntime;
	const transport = makeClient({ jobs: page.contract }, { protocol, runtime, url: "http://localhost/rpc" });
	const {
		api: { jobs: api },
		Client,
	} = transport;
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(value) => Effect.sync(() => value.dispose()),
	);
	function run<A, E>(effect: Effect.Effect<A, E, typeof Client.Identifier | Reactivity.Reactivity>) {
		return AtomRegistry.getResult(registry, Client.runtime.atom(effect));
	}
	return {
		activity: clientActivity(transport),
		api,
		registry,
		retryAction: Client.runtime.fn(api.retry.run),
		run,
		runScheduleNowAction: Client.runtime.fn(api.runScheduleNow.run),
		sync: screenSync(transport, registry),
	};
});

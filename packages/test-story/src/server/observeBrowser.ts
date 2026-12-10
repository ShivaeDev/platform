import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Atom from "effect/reactivity/Atom";
import * as RpcClient from "effect/rpc/RpcClient";
import { browserReadObserver } from "#server/browserReadObserver.ts";
import type { BrowserReadsOptions } from "#server/browserReads.ts";

export const observeBrowser = Effect.fnUntraced(function* (options: BrowserReadsOptions) {
	const { observeProtocol, ...observed } = yield* browserReadObserver(options.contracts);
	const memoMap = yield* Layer.makeMemoMap;
	const protocol = Atom.family((_identity: string | undefined) => {
		// Each session identity opens its own socket, as the page's own client does.
		const layer = Layer.effect(RpcClient.Protocol, observeProtocol).pipe(Layer.provide(Layer.fresh(options.protocol)));
		return Layer.effectContext(Effect.flatMap(Effect.scope, (scope) => Layer.buildWithMemoMap(layer, memoMap, scope)));
	});
	return { ...observed, protocol };
});

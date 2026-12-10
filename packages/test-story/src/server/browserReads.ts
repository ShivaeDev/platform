import * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import type * as RpcClient from "effect/rpc/RpcClient";

export type BrowserSubscription = {
	readonly payload: unknown;
	readonly tag: string;
} & ({ readonly state: "open" | "answered" | "closed" } | { readonly state: "refused"; readonly refusalTag: string });

export interface BrowserRead {
	readonly kind: "query" | "subscription";
	readonly payload: unknown;
	readonly tag: string;
}

export interface BrowserReadsOptions {
	readonly contracts: readonly {
		readonly declaration: { readonly name: string; readonly queries: readonly { readonly name: string }[] };
	}[];
	readonly protocol: Layer.Layer<RpcClient.Protocol>;
}

export const browserReads = Effect.fn("BrowserStory.browserReads")(function* (options: BrowserReadsOptions) {
	const { observeBrowser } = yield* Effect.promise(() => import("#server/observeBrowser.ts"));
	return yield* observeBrowser(options);
});

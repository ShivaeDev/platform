import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import type * as Atom from "effect/reactivity/Atom";
import { clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { CatalogModule } from "#test/catalog-search/declarations.ts";

export function connect(url: string, runtime: Atom.RuntimeFactory) {
	const client = makeClient({ catalog: CatalogModule }, { runtime, url, webSocketConstructor: layerWebSocketConstructor });
	return { activity: clientActivity(client), search: client.api.catalog.search };
}
export type CatalogClient = ReturnType<typeof connect>;

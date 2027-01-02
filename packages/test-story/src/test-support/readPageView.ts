import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import type { browserReads } from "#server/browserReads.ts";
import { onClick, openPage, partOf } from "#test/openPage.ts";
import { ReadPage } from "#test/readPageHost.ts";

export function makePageClient(url: string, protocol: EffectReads["protocol"]) {
	return makeClient({ read: ReadPage }, { protocol, url });
}
type EffectReads = Effect.Success<ReturnType<typeof browserReads>>;
type PageClient = ReturnType<typeof makePageClient>;

const PAGE = `<main>
	<button id="second" type="button">Open second page</button>
	<button id="private" type="button">Open private page</button>
</main>`;

// The page keeps reading what it shows for as long as it stands.
export const readPageView = Effect.fnUntraced(function* (client: PageClient) {
	const page = yield* openPage(PAGE);
	const registry = AtomRegistry.make();
	yield* Effect.addFinalizer(() => Effect.sync(() => registry.dispose()));
	registry.mount(client.runtime);
	function openTitle(id: number) {
		const title = document.createElement("output");
		partOf(page, "main").append(title);
		registry.subscribe(
			(id === 2 ? client.api.read.second : client.api.read.get).query({ id }),
			(result) => {
				title.textContent = AsyncResult.getOrElse(result, () => "Loading");
			},
			{ immediate: true },
		);
	}
	openTitle(1);
	onClick(page, "#second", () => openTitle(2));
	onClick(page, "#private", () => openTitle(3));
	return page;
});

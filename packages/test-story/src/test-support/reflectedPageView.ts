import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { fieldOf, onClick, openPage, partOf } from "#test/openPage.ts";
import { ReflectedPage } from "#test/reflectedPageHost.ts";

export function reflectedPageClient(url: string) {
	return makeClient({ reflected: ReflectedPage }, { url, webSocketConstructor: layerWebSocketConstructor });
}

export const reflectedPageView = Effect.fnUntraced(function* (client: ReturnType<typeof reflectedPageClient>) {
	const page = yield* openPage('<main><output></output><input><button type="button">Save</button></main>');
	const registry = AtomRegistry.make();
	yield* Effect.addFinalizer(() => Effect.sync(() => registry.dispose()));
	registry.subscribe(
		client.api.reflected.title.query(),
		(result) => {
			partOf(page, "output").textContent = AsyncResult.getOrElse(result, () => "Loading");
		},
		{ immediate: true },
	);
	onClick(page, "button", () => {
		const title = fieldOf(page, "input").value;
		Effect.runFork(AtomRegistry.getResult(registry, client.runtime.atom(client.api.reflected.write.run({ title }))));
	});
	return { page, registry };
});

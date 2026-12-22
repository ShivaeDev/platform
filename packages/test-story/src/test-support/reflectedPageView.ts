import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { createElement, useContext, useState } from "react";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { ReflectedPage } from "#test/reflectedPageHost.ts";

export function reflectedPageClient(url: string) {
	return makeClient({ reflected: ReflectedPage }, { url, webSocketConstructor: layerWebSocketConstructor });
}

type PageClient = ReturnType<typeof reflectedPageClient>;

export function ReflectedPageView({ client }: { readonly client: PageClient }) {
	const registry = useContext(RegistryContext);
	const result = useAtomValue(client.api.reflected.title.query());
	const [title, setTitle] = useState("");
	function save() {
		void Effect.runPromise(AtomRegistry.getResult(registry, client.runtime.atom(client.api.reflected.write.run({ title }))));
	}
	return createElement(
		"main",
		null,
		createElement(
			"output",
			null,
			AsyncResult.getOrElse(result, () => "Loading"),
		),
		createElement("input", { onInput: (event) => setTitle(event.currentTarget.value), value: title }),
		createElement("button", { onClick: save, type: "button" }, "Save"),
	);
}

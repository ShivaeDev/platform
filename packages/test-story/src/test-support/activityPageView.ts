import { useAtomRefresh, useAtomValue } from "@effect/atom-react";
import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { createElement, useState } from "react";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { ReadPage } from "#test/readPageHost.ts";

export function activityPageClient(url: string) {
	return makeClient({ read: ReadPage }, { url, webSocketConstructor: layerWebSocketConstructor });
}

type PageClient = ReturnType<typeof activityPageClient>;

function SecondPage({ client }: { readonly client: PageClient }) {
	const result = useAtomValue(client.api.read.second.query({ id: 2 }));
	return createElement(
		"p",
		{ "data-second": true },
		AsyncResult.getOrElse(result, () => "Loading second page"),
	);
}

export function ActivityPageView({ client }: { readonly client: PageClient }) {
	const [second, setSecond] = useState(false);
	const page = client.api.read.get.query({ id: 1 });
	const result = useAtomValue(page);
	const refresh = useAtomRefresh(page);
	return createElement(
		"main",
		null,
		createElement(
			"output",
			null,
			AsyncResult.getOrElse(result, () => "Loading"),
		),
		createElement("button", { onClick: refresh, type: "button" }, "Refresh"),
		createElement("button", { onClick: () => setSecond(true), type: "button" }, "Open second page"),
		second ? createElement(SecondPage, { client }) : null,
	);
}

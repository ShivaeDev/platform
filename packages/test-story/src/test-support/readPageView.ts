import { useAtomValue } from "@effect/atom-react";
import type { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { createElement, useState } from "react";
import { LiveConnection } from "@shivaedev/contract/automaticLive.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import type { browserReads } from "#server/browserReads.ts";
import { ReadPage } from "#test/readPageHost.ts";

export function makePageClient(url: string, protocol: EffectReads["protocol"]) {
	return makeClient({ read: ReadPage }, { protocol, url });
}
type EffectReads = Effect.Success<ReturnType<typeof browserReads>>;
type PageClient = ReturnType<typeof makePageClient>;

function PageTitle({ client, pageId }: { readonly client: PageClient; readonly pageId: number }) {
	const result = useAtomValue((pageId === 2 ? client.api.read.second : client.api.read.get).query({ id: pageId }));
	return createElement(
		"output",
		null,
		AsyncResult.getOrElse(result, () => "Loading"),
	);
}

export function ReadPageView({ client }: { readonly client: PageClient }) {
	const [extra, setExtra] = useState<number>();
	useAtomValue(client.api.read[LiveConnection].connection);
	return createElement(
		"main",
		null,
		createElement(PageTitle, { client, pageId: 1 }),
		extra === undefined ? null : createElement(PageTitle, { client, pageId: extra }),
		createElement("button", { onClick: () => setExtra(2), type: "button" }, "Open second page"),
		createElement("button", { onClick: () => setExtra(3), type: "button" }, "Open private page"),
	);
}

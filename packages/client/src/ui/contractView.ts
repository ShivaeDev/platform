import { Schema } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { ClientContract, ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { ForSignedIn, NameOf, NeedsContract } from "#ui/needs.ts";
import { RunningApp } from "#ui/runningApp.ts";

type NeedsOf<TContract, R> = ForSignedIn | NeedsContract<NameOf<TContract>> | R;
type Draws<TContract, TGiven, R> = <M>(
	h: Html.H<M>,
	...given: [TGiven] extends [undefined] ? [] : [given: TGiven]
) => View.Content<M, NeedsOf<TContract, R>>;

// A ready part of a package that finds the app's client of its contract by itself, so an app draws it without handing it anything.
export function contractView<TContract extends ClientContract, R, TGiven = undefined>(
	name: string,
	contract: TContract,
	view: (h: Html.H<never>, api: ContractClient<TContract>, given: TGiven) => View.Content<never, R>,
): Draws<TContract, TGiven, R>;
export function contractView<TContract extends ClientContract, R>(
	name: string,
	contract: TContract,
	view: (h: Html.H<never>, api: ContractClient<TContract>, given: unknown) => View.Content<never, R>,
) {
	const Part = Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name,
		props: Schema.Struct({ given: Schema.Unknown }),
		reads: { app: RunningApp },
	}).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const api = h.reads.app?.client.clientFor(contract);
			return h.div.style({ display: "contents" }).children(api !== undefined && view(h, api, h.props.given));
		},
	});
	return <M>(h: Html.H<M>, given?: unknown) => Part(h, { props: { given } });
}

import { Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { ClientContract } from "@shivaedev/contract/makeClient.ts";
import type { Tagged } from "#ui/AnswersShown.ts";
import type { GoTo } from "#ui/GoTo.ts";
import { RunningApp } from "#ui/runningApp.ts";

export interface Drawn<Msg> {
	readonly given: object;
	readonly key: string | undefined;
	readonly tells: (event: Tagged) => Msg;
}

type Draws = <Msg>(h: Html.H<Msg>, drawn: Drawn<Msg>) => View.Content<Msg, AtomRegistry | GoTo>;

interface Inside {
	readonly draws: Draws;
	readonly events: Schema.Codec<Tagged, unknown>;
	readonly name: string;
}

// A ready part of a package finds the app's client of its contract by itself, so an app draws it without handing it anything.
export function withClient(contract: ClientContract, { draws, events, name }: Inside): Draws {
	const Around = Html.component({
		events,
		message: events,
		model: Schema.Null,
		name: `${name}Client`,
		props: Schema.Struct({ given: Schema.ObjectKeyword }),
		reads: { app: RunningApp },
	}).make({
		init: () => null,
		update: ($, event) => $.emit(event),
		view: (h) => {
			const api = h.reads.app?.client.clientFor(contract);
			const { given } = h.props;
			return h.div
				.style({ display: "contents" })
				.children(api !== undefined && draws(h, { given: { ...given, api }, key: undefined, tells: (event) => event }));
		},
	});
	return (h, { given, key, tells }) => Around(h, { ...(key !== undefined && { key }), onEmit: tells, props: { given } });
}

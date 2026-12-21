import { RegistryContext } from "@effect/atom-react";
import { Cause, Deferred, Effect, Layer, Option, Schema } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as Reactivity from "effect/reactivity/Reactivity";
import { createElement } from "react";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { type QueryOptions, useQuery } from "#client/resultState.ts";
import { statusWords } from "#test/outcomeWords.ts";
import { QueryFeedbackScreen } from "#test/QueryFeedbackScreen.tsx";
import { REPORTS_KEY } from "#test/reportsKey.ts";

export interface Unavailable {
	readonly _tag: "Unavailable";
	readonly message: string;
}

export type Query = Atom.Atom<AsyncResult.AsyncResult<string, Unavailable>>;

const Shown = Schema.Struct({ data: Schema.String, failure: Schema.String, status: Schema.String });
export type Shown = typeof Shown.Type;
const ShownText = Schema.fromJsonString(Shown);

export function heldReads() {
	const held = new Map<string, Deferred.Deferred<string, Unavailable>>();
	let gate = Deferred.makeUnsafe<string, Unavailable>();
	const interrupted: string[] = [];
	const queries = Atom.family((payload: string) =>
		Atom.make(Effect.suspend(() => Deferred.await(gate)).pipe(Effect.onInterrupt(() => Effect.sync(() => interrupted.push(payload))))).pipe(
			Atom.setIdleTTL(0),
			Atom.withReactivity([REPORTS_KEY]),
		),
	);
	const runtime = Atom.runtime(Layer.empty);
	const invalidation = runtime.fn<void>()(() => Reactivity.invalidate([REPORTS_KEY]));
	return {
		held: (label: string) => {
			const found = held.get(label);
			if (found === undefined) {
				throw new Error(`No read named ${label} was started`);
			}
			return found;
		},
		interrupted,
		invalidation,
		next: (label: string) => {
			gate = Deferred.makeUnsafe<string, Unavailable>();
			held.set(label, gate);
		},
		queries,
	};
}

function QueryProbe({ atom, options }: { readonly atom: Query; readonly options: QueryOptions }) {
	const query = useQuery(atom, options);
	const failure = Option.getOrNull(Option.flatMap(query.cause, Cause.findErrorOption));
	const shown: Shown = {
		data: Option.getOrElse(query.data, () => "none"),
		failure: failure === null ? "none" : `${failure._tag}: ${failure.message}`,
		status: statusWords(query),
	};
	return createElement("button", { onClick: query.refresh, type: "button" }, JSON.stringify(shown));
}

export const queryView = Effect.fnUntraced(function* (view: Rendered, atom: Query, options: QueryOptions = {}, feedbackPanels = 0) {
	const { registry, container } = view;
	function render(next: Query, nextOptions = options, owner = registry) {
		return view.render(
			createElement(
				RegistryContext.Provider,
				{ value: owner },
				feedbackPanels === 0
					? createElement(QueryProbe, { atom: next, options: nextOptions })
					: Array.from({ length: feedbackPanels }, (_, panel) =>
							createElement(QueryFeedbackScreen, { atom: next, key: panel, options: nextOptions }),
						),
			),
		);
	}
	yield* render(atom);
	return {
		container,
		invalidate: async (invalidation: Atom.AtomResultFn<void, void>) => {
			await reactAct(async () => registry.set(invalidation, undefined));
		},
		registry,
		render,
		shown: () => Schema.decodeUnknownSync(ShownText)(container.querySelector("button")?.textContent ?? ""),
		unmount: view.unmount,
	};
});

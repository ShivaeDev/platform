import { Effect, Option, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { causeWords, errorWords } from "@shivaedev/test-story/server/answers.ts";
import { until } from "@shivaedev/test-story/server/until.ts";

export const openRegistry = Effect.acquireRelease(
	Effect.sync(() => AtomRegistry.make()),
	(registry) => Effect.sync(() => registry.dispose()),
);

// What the person would read: the kind of failure and its sentence, without the list of every query that the host does know.
export function sentence(error: unknown) {
	const words = error instanceof Error && error.message !== "" ? `${errorWords(error)}: ${error.message}` : errorWords(error);
	return words.replace(/Expected \{.+\}/u, "Expected a query of this app");
}

function wordsOf(result: AsyncResult.AsyncResult<string, unknown>) {
	if (AsyncResult.isInitial(result) || result.waiting) {
		return undefined;
	}
	return AsyncResult.isSuccess(result) ? result.value : causeWords(result.cause, sentence);
}

export function screenOf<TView extends string>(
	registry: AtomRegistry.AtomRegistry,
	views: Readonly<Record<TView, Atom.Atom<AsyncResult.AsyncResult<string, unknown>>>>,
) {
	const shown = new Map<TView, string[]>();
	const stops = new Map<TView, () => void>();
	function untilView(view: TView, matches: (words: string | undefined) => boolean, name: string) {
		return until(Stream.map(AtomRegistry.toStream(registry, views[view]), wordsOf), matches, { name: `${view} ${name}` });
	}
	function startsOpening(view: TView) {
		return Effect.sync(() => {
			const seen: string[] = [];
			function look(result: AsyncResult.AsyncResult<string, unknown>) {
				const words = wordsOf(result);
				if (words !== undefined && words !== seen.at(-1)) {
					seen.push(words);
				}
			}
			shown.set(view, seen);
			stops.set(view, registry.subscribe(views[view], look, { immediate: true }));
		});
	}
	return {
		closesView: (view: TView) => Effect.sync(() => stops.get(view)?.()),
		glimpses: (view: TView) =>
			Effect.map(startsOpening(view), () => Option.getOrElse(AsyncResult.value(registry.get(views[view])), () => "nothing yet")),
		opens: (view: TView) =>
			Effect.andThen(
				startsOpening(view),
				untilView(view, (words) => words !== undefined, "answered"),
			),
		refreshes: (view: TView) => {
			registry.refresh(views[view]);
			return untilView(view, (words) => words !== undefined, "refreshed");
		},
		sees: (view: TView) => Effect.sync(() => shown.get(view)?.at(-1) ?? "still loading"),
		shown: (view: TView) => Effect.sync(() => [...(shown.get(view) ?? [])]),
		startsOpening,
		untilShows: (view: TView, words: string) => untilView(view, (now) => now === words, `shows ${words}`),
	};
}

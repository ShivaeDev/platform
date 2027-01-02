import { type Cause, Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";

type Names = readonly string[];
type Answer = AsyncResult.AsyncResult<Names, never>;

// What a server offers for a question. A story says when it answers, what it answers after that, and when it can't be reached.
export function liveChoices() {
	const now = new Map<string, Answer>();
	const pages = new Map<string, Set<(next: Answer) => void>>();
	const asked: string[] = [];
	const gone = new Map<string, PromiseWithResolvers<void>>();
	function goneFor(question: string) {
		const known = gone.get(question) ?? Promise.withResolvers<void>();
		gone.set(question, known);
		return known;
	}
	const of = Atom.family((question: string) =>
		Atom.make((get): Answer => {
			asked.push(question);
			const reads = pages.get(question) ?? new Set();
			pages.set(question, reads);
			function hears(next: Answer) {
				get.setSelf(next);
			}
			reads.add(hears);
			get.addFinalizer(() => {
				reads.delete(hears);
				goneFor(question).resolve();
			});
			return now.get(question) ?? AsyncResult.initial(true);
		}),
	);
	function tells(question: string, next: Answer) {
		now.set(question, next);
		for (const page of pages.get(question) ?? []) {
			page(next);
		}
	}
	return {
		answers: (question: string, ...names: Names) => tells(question, AsyncResult.success(names)),
		asked: () => asked,
		fails: (question: string, cause: Cause.Cause<never>) => tells(question, AsyncResult.failure(cause)),
		// Ends once no page asks this question any more.
		letsGo: (question: string) => Effect.promise(() => goneFor(question).promise),
		of,
	};
}

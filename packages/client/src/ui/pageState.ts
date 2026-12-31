import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { type Answers, answersOf } from "#ui/answers.ts";
import type { AnyPages, ShownProps } from "#ui/shownPage.ts";

export type PageState = "failed" | "missing" | "read" | "reading" | "rereading";

function stateOf(answers: Answers): PageState {
	if (answers._tag === "Failed") {
		const failed = answers.missing ? "missing" : "failed";
		return answers.waiting ? "rereading" : failed;
	}
	return answers._tag === "Read" ? "read" : "reading";
}

// How far the queries are that a page waits for. One without any is there at once.
export function pageState(pages: AnyPages) {
	return UiAtom.family(
		Atom.family(({ as, route }: ShownProps): Atom.Atom<PageState> => {
			const queries = pages[as]?.queries?.(route);
			if (queries === undefined) {
				return Atom.make("read");
			}
			const answers = answersOf(queries);
			return Atom.readable(
				(get) => stateOf(get(answers)),
				(refresh) => refresh(answers),
			).pipe(Atom.setIdleTTL(0));
		}),
		{ name: "PageState" },
	);
}

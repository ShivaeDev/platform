import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { type Answers, answersOf } from "#ui/answers.ts";
import { pageAnswers } from "#ui/pageAnswers.ts";
import type { AnyPages, ShownProps } from "#ui/shownPage.ts";
import { wholePage } from "#ui/wholePage.ts";

export type PageState = "failed" | "missing" | "read" | "reading" | "reloading" | "rereading" | "unloaded";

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
			const page = pages[as];
			const code = page?.code;
			if (code === undefined && page?.queries === undefined) {
				return Atom.make("read");
			}
			let answers: Atom.Atom<Answers> | undefined;
			return Atom.readable(
				(get): PageState => {
					const loading = code === undefined ? undefined : get(code);
					if (loading === undefined || AsyncResult.isSuccess(loading)) {
						answers ??= pageAnswers(wholePage(page), route) ?? answersOf({});
						return stateOf(get(answers));
					}
					if (!AsyncResult.isFailure(loading)) {
						return "reading";
					}
					return loading.waiting ? "reloading" : "unloaded";
				},
				(refresh) => {
					if (answers !== undefined) {
						refresh(answers);
					} else if (code !== undefined) {
						refresh(code);
					}
				},
			).pipe(Atom.setIdleTTL(0));
		}),
		{ name: "PageState" },
	);
}

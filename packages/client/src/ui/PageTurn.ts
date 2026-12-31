import { Schema } from "effect";
import type { PageState } from "#ui/pageState.ts";
import { PageShown, type ShownProps } from "#ui/shownPage.ts";

export const PageTurn = Schema.Struct({
	// It could not be read, and a link led here from the same page with another search. Then nothing of that one stays under this one's name.
	apart: Schema.Boolean,
	before: Schema.NullOr(PageShown),
	// Nobody went anywhere, as with the page the browser started with or another try. The router announces every other
	// page that opens, but not another search of the same page.
	quiet: Schema.Boolean,
	said: Schema.Literals(["failed", "nothing", "opened", "opening"]),
	visit: Schema.Int,
	waiting: Schema.Boolean,
});
export type PageTurn = typeof PageTurn.Type;

export function isAsking(state: PageState) {
	return state === "reading" || state === "rereading" || state === "reloading";
}

export function asksMore(turn: PageTurn, state: PageState): PageTurn {
	const waiting = state === "reading" || turn.waiting;
	return { ...turn, quiet: turn.quiet || !waiting, said: waiting && turn.before === null ? "nothing" : "opening", waiting };
}

function outcome({ quiet, said }: PageTurn, state: PageState, isSamePage: boolean) {
	if (!(quiet || (isSamePage && said === "opening"))) {
		return "nothing";
	}
	if (state === "read" || state === "missing") {
		return "opened";
	}
	return said === "opening" ? "failed" : "nothing";
}

export function arrives(turn: PageTurn, state: PageState, { href, page }: ShownProps): PageTurn {
	const { before, waiting } = turn;
	const isOtherSearch = before?.page === page && before.href !== href;
	return {
		...turn,
		apart: turn.apart || (state === "failed" && waiting && isOtherSearch),
		said: outcome(turn, state, before?.page === page),
		waiting: false,
	};
}

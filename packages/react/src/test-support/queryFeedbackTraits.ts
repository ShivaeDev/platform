import type { Effect } from "effect";
import { recordErrorReports } from "#test/errorReports.ts";
import { queryStories } from "#test/queryStories.ts";
import { queryVerbs } from "#test/queryVerbs.ts";
import { queryView } from "#test/queryView.ts";

type Steps = (verbs: ReturnType<typeof queryVerbs>) => Generator<Effect.Effect<unknown, unknown, never>, void>;

function feedbackAfter(line: string, steps?: Steps, panels = 1) {
	return queryStories.trait("screen", `query feedback inside an application shell and error boundary: ${line}`, function* ({ screen, state }) {
		yield* recordErrorReports(state.errorReports);
		const root = yield* screen.open();
		state.reads.next("first");
		state.view = yield* queryView(root, state.reads.queries("first"), {}, panels);
		if (steps) {
			yield* steps(queryVerbs(state, screen));
		}
		state.marked = { content: root.container.querySelector("article"), shell: root.container.querySelector('[name="shell"]') };
	});
}

export function feedbackWaiting() {
	return feedbackAfter("the first read waits");
}

export function feedbackWaitingInTwoPanels() {
	return feedbackAfter("two panels show the same query and its first read waits", undefined, 2);
}

export function feedbackFirstReadCrashed() {
	return feedbackAfter("the shell input holds Shell draft and the first read crashed with Broken query", function* (verbs) {
		yield* verbs.type("shell", "Shell draft");
		yield* verbs.die("first", new Error("Broken query"));
	});
}

export function feedbackFirstReadFailed() {
	return feedbackAfter("the shell input holds Shell draft and the first read failed as Unavailable: Offline", function* (verbs) {
		yield* verbs.type("shell", "Shell draft");
		yield* verbs.fail("first", "Offline");
	});
}

export function feedbackRefreshFailed() {
	return feedbackAfter(
		"the first read answered Last success, the content input holds Unsaved input and a refresh failed as Unavailable: Offline",
		function* (verbs) {
			yield* verbs.answer("first", "Last success");
			yield* verbs.type("local", "Unsaved input");
			yield* verbs.refresh();
			yield* verbs.fail("refresh", "Offline");
		},
	);
}

export function feedbackRefreshing() {
	return feedbackAfter("the first read answered Last success, the content input holds Unsaved input and a refresh waits", function* (verbs) {
		yield* verbs.answer("first", "Last success");
		yield* verbs.type("local", "Unsaved input");
		yield* verbs.refresh();
	});
}

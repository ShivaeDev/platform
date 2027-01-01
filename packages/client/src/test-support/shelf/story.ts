import { type Duration, Effect } from "effect";
import { TestClock } from "effect/testing";
import { rememberSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type OpenShelf, openShelf } from "#test/shelf/open.ts";
import { sessionOf } from "#test/shelf/people.ts";
import { readerVerbs } from "#test/shelf/readerVerbs.ts";

export const shelf = storyKit({
	create: () => openShelf,
	inspect: ({ page }) => ({ address: page.href?.(), shown: page.container?.textContent }),
	name: "an app of pages",
	stages: ["server", "page"],
	verbs: (engine, story) => {
		const ada = readerVerbs(engine, story.tell);
		const { letsGo, letsItsCodeGo, ...server } = engine.server.verbs;
		return {
			ada,
			passes: (time: Duration.Input) => Effect.andThen(TestClock.adjust(time), ada.settles()),
			theServer: {
				...server,
				letsGo: (start: string) => Effect.andThen(letsGo(start), ada.settles()),
				letsItsCodeGo: () => Effect.andThen(letsItsCodeGo(), ada.settles()),
			},
		};
	},
});

const opened = Effect.fnUntraced(function* (engine: OpenShelf, path: string, root?: HTMLElement) {
	yield* engine.opens(path, root);
	yield* readerVerbs(engine, () => undefined).settles();
});

export function opens(path: string) {
	return shelf.trait("page", `Ada has ${path} open`, (engine) => {
		engine.signedIn.as = sessionOf("Ada", false);
		return opened(engine, path);
	});
}

export function keepsLoansAndOpens(path: string) {
	return shelf.trait("page", `Ada keeps the loans and has ${path} open`, (engine) => {
		engine.signedIn.as = sessionOf("Ada", true);
		return opened(engine, path);
	});
}

export function visits(path: string) {
	return shelf.trait("page", `Ada is not signed in and opens ${path}`, (engine) => opened(engine, path));
}

export function visitsUnrecognized(path: string) {
	return shelf.trait("page", `Ada opens ${path}, and nothing comes back for who she is`, (engine) => {
		engine.signedIn.isSilent = true;
		return opened(engine, path);
	});
}

export function visitsRemembered(path: string) {
	return shelf.trait(
		"page",
		`the device remembers Ada, who opens the finished ${path}, and nothing comes back for who she is`,
		Effect.fnUntraced(function* (engine: OpenShelf) {
			yield* rememberSession(sessionOf("Ada", false));
			engine.signedIn.isSilent = true;
			yield* opened(engine, path, yield* engine.finishedPage(path));
		}),
	);
}

export const hasDraft = shelf.trait("server", "the device keeps a draft of Ada's", () =>
	Effect.acquireRelease(
		Effect.sync(() => localStorage.setItem("@shivaedev/form/draft/Ada/memo", "{}")),
		() => Effect.sync(() => localStorage.clear()),
	),
);

export function missesOnce(path: string) {
	return shelf.trait("page", `Ada is not signed in and opens ${path}, and the first question who the guest is fails`, (engine) => {
		engine.signedIn.misses = 1;
		return opened(engine, path);
	});
}

export function unanswered(name: string) {
	return shelf.trait("server", `nothing comes back for ${name}`, ({ server }) => server.verbs.holds(name));
}

export function lost(name: string) {
	return shelf.trait("server", `there is no ${name}`, ({ server }) => server.verbs.loses(name));
}

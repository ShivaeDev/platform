import { type Duration, Effect } from "effect";
import { TestClock } from "effect/testing";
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

const opened = Effect.fnUntraced(function* (engine: OpenShelf, path: string) {
	yield* engine.opens(path);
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

export function unanswered(name: string) {
	return shelf.trait("server", `nothing comes back for ${name}`, ({ server }) => server.verbs.holds(name));
}

export function lost(name: string) {
	return shelf.trait("server", `there is no ${name}`, ({ server }) => server.verbs.loses(name));
}

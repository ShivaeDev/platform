import { NodeServices } from "@effect/platform-node";
import { Effect, Layer } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { playwright } from "#adapters/playwright.ts";
import { Browser } from "#Browser.ts";
import { startHost } from "#test/startHost.ts";

export const pageErrors = storyKit({
	clock: "test",
	*create() {
		const host = yield* startHost;
		const session = yield* (yield* Browser).open;
		const page = yield* session.newPage;
		return { host, page };
	},
	inspect: ({ host }) => ({ visits: host.visits }),
	layer: playwright.pipe(Layer.provideMerge(NodeServices.layer)),
	name: "page errors",
	stages: [],
	verbs: ({ host, page }, story) => ({
		uncaughtErrors: () => page.uncaughtErrors,
		visits: (path: string) => {
			story.tell(`the page visits ${path}`);
			return page.visit(new URL(path, host.url).href).pipe(Effect.andThen(page.checkText(path === "/throws" ? "Broken page" : "Local app")));
		},
	}),
});

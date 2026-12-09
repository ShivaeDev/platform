import { createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { DateTime, Effect } from "effect";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { App } from "#client/App.tsx";
import { accountModule } from "#client/accountModule.tsx";
import { marketingModule } from "#client/marketing/module.tsx";
import { appAuth } from "#test-support/appAuth.ts";
import { acquireScreen, type ScreenSurface, screenView } from "#test-support/screenState.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

interface Site extends ScreenSurface {
	history?: RouterHistory;
}

function location(engine: Site) {
	return engine.history?.location ?? window.location;
}

export const marketingSite = storyKit({
	clock: Effect.runSync(DateTime.now),
	create: (): Site => ({ view: undefined }),
	inspect: (engine) => ({ path: location(engine).pathname, text: engine.view?.container.textContent }),
	name: "marketing site",
	stages: ["screen"],
	verbs: (engine, story) => {
		const ui = uiScreenVerbs(engine, story.tell);
		return {
			follow: (name: string) => Effect.andThen(ui.clickControl({ name, role: "link" }), ui.settle()),
			heading: ui.heading,
			// The marketing layout carries the Site navigation; the app's own pages render inside its shell instead.
			layout: () =>
				Effect.sync(() =>
					screenView(engine).container.querySelector('nav[aria-label="Site"]') === null ? "the app's shell" : "the marketing layout",
				),
			path: () => Effect.sync(() => location(engine).pathname),
			returnTo: () => Effect.sync(() => new URLSearchParams(location(engine).search).get("returnTo") ?? "none"),
			settle: ui.settle,
			signsOut: () => Effect.andThen(ui.clickControl({ name: "Sign out", role: "button" }), ui.settle()),
		};
	},
});

export type SiteHistory = "its own history" | "the browser's history";

export function openedAt(path: string, viewer: "alice" | undefined, history: SiteHistory) {
	return marketingSite.trait("screen", `${viewer ?? "a signed-out visitor"} opens the app at ${path} in ${history}`, function* (engine) {
		const fixture = appAuth({ baseUrl: "http://marketing.story.test", signedIn: viewer !== undefined });
		if (history === "its own history") {
			engine.history = createMemoryHistory({ initialEntries: [path] });
		} else {
			// The screen outlives this trait's scope, so the router still listens when the address goes back.
			yield* Effect.acquireRelease(
				Effect.sync(() => window.history.replaceState(null, "", path)),
				() => Effect.promise(() => reactAct(async () => window.history.replaceState(null, "", "/"))),
			);
		}
		const view = yield* acquireScreen(engine);
		engine.pending = () => fixture.sessionPending(view.registry);
		yield* view.render(<App app={clientApp([accountModule, marketingModule])} auth={fixture.auth} history={engine.history} />);
	});
}

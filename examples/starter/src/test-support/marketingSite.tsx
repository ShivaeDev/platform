import { createMemoryHistory, type RouterHistory } from "@tanstack/react-router";
import { DateTime, Effect } from "effect";
import { act } from "react";
import { authCall } from "@shivaedev/identity/client/adapters/authCall.ts";
import { authAction } from "@shivaedev/react/client/authAction.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { expectNoReactWarnings } from "@shivaedev/test-story/client/adapters/react.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { AuthActions } from "#client/adapters/auth.ts";
import { marketingModule } from "#client/marketing/module.tsx";
import { routing } from "#client/routing.tsx";
import { notesClient } from "#modules/notes/test-support/client.ts";
import { fakeHostApp } from "#modules/notes/test-support/fakeHostApp.ts";
import { screenAuth } from "#modules/notes/test-support/screenAuth.ts";
import { acquireScreen, type ScreenSurface, screenView } from "#test-support/screenState.ts";

const warnings = expectNoReactWarnings();

export const marketingSite = storyKit({
	clock: Effect.runSync(DateTime.now),
	*create() {
		const response = Promise.withResolvers<{ readonly data: object; readonly error: null }>();
		const client = yield* notesClient();
		const auth: AuthActions = { ...screenAuth(), signOut: authAction(authCall<void, object, never>(() => response.promise)) };
		const screen: ScreenSurface = { view: undefined };
		const view = yield* acquireScreen(screen, {
			onCaughtError: (error, info) => warnings.expectCaughtError((caught) => caught instanceof Error && caught.name === "Unauthorized")(error, info),
		});
		const app = fakeHostApp(client.options, () => undefined, [marketingModule]);
		const opened: { history?: RouterHistory } = {};
		function render(signedIn: boolean) {
			client.session.signedIn = signedIn;
			return view.render(
				<SessionApp
					{...routing}
					app={app}
					auth={auth}
					history={opened.history}
					recheck={() => undefined}
					session={signedIn ? { user: { id: "alice", permissions: [] } } : null}
				/>,
			);
		}
		function location() {
			return opened.history?.location ?? window.location;
		}
		return { ...screen, location, opened, render, response };
	},
	inspect: (engine) => ({ path: engine.location().pathname, text: screenView(engine).container.textContent }),
	name: "marketing site",
	stages: ["screen"],
	verbs: (engine, story) => {
		const driver = screenDriver({
			act,
			pending: () => screenView(engine).container.querySelector('[role="status"]') !== null,
			root: () => screenView(engine).container,
			tell: story.tell,
		});
		return {
			follow: (name: string) => Effect.andThen(driver.click({ name, role: "link" }), driver.settle()),
			heading: () => Effect.sync(() => screenView(engine).container.querySelector("h1")?.textContent ?? "no heading"),
			// The marketing layout carries the Site navigation; the app's own pages render inside its shell instead.
			layout: () =>
				Effect.sync(() =>
					screenView(engine).container.querySelector('nav[aria-label="Site"]') === null ? "the app's shell" : "the marketing layout",
				),
			path: () => Effect.sync(() => engine.location().pathname),
			returnTo: () => Effect.sync(() => new URLSearchParams(engine.location().search).get("returnTo") ?? "none"),
			settle: driver.settle,
			signsOut: () =>
				Effect.gen(function* () {
					yield* driver.click({ name: "Sign out", role: "button" });
					yield* Effect.promise(() =>
						act(async () => {
							story.tell("the sign-out response arrives");
							engine.response.resolve({ data: {}, error: null });
							await engine.response.promise;
						}),
					);
					yield* driver.settle();
					yield* Effect.promise(() => {
						story.tell("the session owner finds the session gone");
						return engine.render(false);
					});
					yield* driver.settle();
				}),
		};
	},
});

export type SiteHistory = "its own history" | "the browser's history";

export function openedAt(path: string, viewer: "alice" | undefined, history: SiteHistory) {
	return marketingSite.trait("screen", `${viewer ?? "a signed-out visitor"} opens the app at ${path} in ${history}`, function* (engine) {
		if (history === "its own history") {
			engine.opened.history = createMemoryHistory({ initialEntries: [path] });
		} else {
			// The screen outlives this trait's scope, so the router still listens when the address goes back.
			yield* Effect.acquireRelease(
				Effect.sync(() => window.history.replaceState(null, "", path)),
				() => Effect.promise(() => act(async () => window.history.replaceState(null, "", "/"))),
			);
		}
		yield* Effect.promise(() => engine.render(viewer !== undefined));
	});
}

import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { countWords } from "@shivaedev/test-story/server/answers.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { relaunchApp } from "#modules/notes/test-support/screenSetup.tsx";
import type { Screen } from "#modules/notes/test-support/screenState.ts";
import { screenView } from "#test-support/screenState.ts";

export function authScreenVerbs(engine: Screen, tell: (line: string) => void) {
	function auth() {
		if (engine.auth === undefined) {
			throw new Error("The app's injected auth client is not open");
		}
		return engine.auth;
	}
	function refresh() {
		const view = engine.view;
		if (view === undefined) {
			throw new Error("The app is not open");
		}
		return auth().auth.session.refresh.pipe(Effect.provideService(AtomRegistry.AtomRegistry, view.registry));
	}
	const quietly = screenDriver({ act: reactAct, root: () => screenView(engine).container, tell: () => undefined });
	return {
		authenticated: () =>
			Effect.sync(() =>
				engine.login.authenticated.length === 0 ? "not authenticated" : `authenticated by ${engine.login.authenticated.join(" then ")}`,
			),
		authenticationCalls: () => Effect.sync(() => engine.login.calls),
		authRequests: () => Effect.sync(() => auth().requests.map((url) => `${url.host}${url.pathname}`)),
		expireSession: () =>
			Effect.sync(() => {
				tell("alice's notes session expires");
				engine.client.session.signedIn = false;
			}),
		failSessionCheck: () =>
			Effect.sync(() => {
				tell("the session check provider becomes unavailable");
				auth().fail();
			}),
		href: () =>
			Effect.sync(() => {
				if (engine.history === undefined) {
					throw new Error("No app history is open");
				}
				return engine.history.location.href;
			}),
		recoverSessionCheck: () =>
			Effect.sync(() => {
				tell("the session check provider recovers");
				auth().recover();
			}),
		refreshSession: () =>
			Effect.suspend(() => {
				tell("the app's auth client refreshes the session");
				return act(refresh());
			}),
		refreshSessionOutcome: () =>
			Effect.promise(async () => {
				tell("the app's auth client checks the session and reports its outcome");
				let outcome: string | undefined;
				await reactAct(async () => {
					outcome = await Effect.runPromise(
						refresh().pipe(Effect.match({ onFailure: (failure) => ("_tag" in failure ? failure._tag : failure.code), onSuccess: () => "checked" })),
					);
				});
				return outcome;
			}),
		relaunches: () =>
			Effect.gen(function* () {
				tell("the app launches again, and its session check is held");
				yield* relaunchApp(engine);
			}),
		releaseSessionCheck: () =>
			Effect.promise(async () => {
				tell("the held session check answers");
				await reactAct(() => Promise.resolve(auth().releaseSessionCheck()));
			}),
		sessionCheckStatus: () => Effect.sync(() => (engine.view?.container.textContent.includes("Checking your session") ? "shown" : "not shown")),
		sessionChecks: () =>
			Effect.sync(() => countWords(auth().requests.filter((url) => url.pathname === "/api/auth/get-session").length, "session check")),
		signOutCalls: () => Effect.sync(() => countWords(engine.signOutCalls.length, "sign-out request")),
		submitsCredentials: (mode: "sign-in" | "sign-up") =>
			Effect.gen(function* () {
				tell(`alice submits her ${mode} details`);
				if (mode === "sign-up") {
					yield* quietly.click({ name: "Create an account", role: "button" });
					yield* quietly.enter({ label: "Name" }, "Alice");
				}
				yield* quietly.enter({ label: "Email" }, "alice@app.test");
				yield* quietly.enter({ label: "Password" }, "correct-horse");
				yield* quietly.submit();
			}),
		switchSession: (id: string) =>
			Effect.suspend(() => {
				tell(`the authentication owner switches to ${id}'s session`);
				if (engine.switchSession === undefined) {
					return Effect.die(new Error("A session app is not open"));
				}
				return engine.switchSession(id);
			}),
	};
}

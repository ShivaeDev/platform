import { DateTime, type Duration, Effect, Exit, Scope } from "effect";
import { TestClock } from "effect/testing";
import { vi } from "vitest";
import { focusNow } from "@shivaedev/test-kits/ui/adapters/focusNow.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { withControlledDate } from "@shivaedev/test-story/server/adapters/withControlledDate.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { givePassword } from "#test/accountChanges.ts";
import { assistantOf } from "#test/assistantOf.ts";
import { drawnBy } from "#test/drawnBy.ts";
import { startHost } from "#test/McpHost.ts";
import { connect, listTools, whoami } from "#test/mcpClient.ts";
import { openMcpPage } from "#test/openMcpPage.tsx";
import { postgres, testDatabase } from "#test/postgres.ts";
import { allowUnasked, type ClientKind, pageFor, registerUnasked, startSignIn } from "#test/signInClient.ts";
import { signInOnPage } from "#test/signInOnPage.ts";
import type { Member } from "#test/team.ts";
import { openProgramPage } from "#test/ui/openProgramPage.ts";

const CHANGES = {
	"another address for her answer": (address: URL) => address.searchParams.set("redirect_uri", "https://elsewhere.test/callback"),
	"no request": (address: URL) => {
		address.search = "";
	},
};

const openPage = drawnBy === "react" ? openMcpPage : openProgramPage;

const PASSWORD = "the-password-of-ada";

const start = Effect.fnUntraced(function* () {
	const state: {
		address: URL;
		browser: Scope.Closeable | undefined;
		finish: Effect.Success<ReturnType<typeof startSignIn>>["finish"] | undefined;
		page: Effect.Success<ReturnType<typeof openPage>> | undefined;
		person: Member;
	} = { address: new URL("http://localhost/consent"), browser: undefined, finish: undefined, page: undefined, person: "Ada" };
	return { host: yield* startHost("public"), state };
});

const opensPage = Effect.fnUntraced(function* (
	{ host, state }: Effect.Success<ReturnType<typeof start>>,
	person: Member,
	path: string,
	tell: (line: string) => void,
) {
	yield* state.browser === undefined ? Effect.void : Scope.close(state.browser, Exit.void);
	const browser = yield* Scope.fork(yield* Effect.scope);
	const page = yield* openPage(host, person, path, tell).pipe(Scope.provide(browser));
	Object.assign(state, { browser, page });
	yield* page.settle();
	return page.text();
});

const namesToken = Effect.fnUntraced(function* (state: Effect.Success<ReturnType<typeof start>>["state"], name: string) {
	const page = yield* Effect.fromNullishOr(state.page);
	yield* page.enter({ label: "Name of the program" }, name);
	yield* page.click({ name: "Create token", role: "button" });
	yield* page.settle();
	return page.text();
});

// A program runs outside the browser, so it does not send its calls through the page.
function closesBrowser({ browser }: Effect.Success<ReturnType<typeof start>>["state"]) {
	return Effect.flatMap(Effect.fromNullishOr(browser), (open) => Scope.close(open, Exit.void));
}

export const consentStory = storyKit({
	around: <A, E, R>(effect: Effect.Effect<A, E, R>) => withIsolatedDatabase(withControlledDate(effect)),
	clock: DateTime.makeUnsafe("2026-01-01T00:00:00Z"),
	create: start,
	inspect: ({ state }) => ({ address: state.address.href }),
	layer: postgres,
	name: "an app's pages for programs",
	runIf: testDatabase,
	stages: [],
	verbs: ({ host, state }, story) => ({
		allowsWithoutPage: Effect.fnUntraced(function* () {
			story.tell(`${state.person} allows the program without the page`);
			return yield* allowUnasked(host, state.person, state.address);
		}),
		asks: Effect.fnUntraced(function* (kind: ClientKind = {}, person: Member = "Ada") {
			state.person = person;
			story.tell(`a program asks to use the app as ${person}: ${JSON.stringify(kind)}`);
			const { authorization, finish } = yield* startSignIn(host, kind);
			state.address = yield* pageFor(host, authorization, person);
			state.finish = finish;
		}),
		asksWithToken: Effect.fnUntraced(function* (token: string) {
			yield* closesBrowser(state);
			return yield* whoami(`${host.baseUrl}/mcp`, { authorization: `Bearer ${token}` });
		}),
		browserRefusesToCopy: () => {
			story.tell("Ada's browser refuses to copy");
			return Effect.acquireRelease(
				Effect.sync(() =>
					(["write", "writeText"] as const).map((way) =>
						vi.spyOn(navigator.clipboard, way).mockRejectedValue(new DOMException("Denied", "NotAllowedError")),
					),
				),
				(ways) => Effect.sync(() => ways.map((way) => way.mockRestore())),
			);
		},
		connectsAnAssistant: () => {
			story.tell("Ada connects the assistant of the test kit");
			return assistantOf(host, "Ada");
		},
		connectsSignedOut: Effect.fnUntraced(function* (stays: Duration.Input) {
			story.tell("a program asks while Ada is signed out, and she signs in on the page she comes to");
			const { authorization } = yield* startSignIn(host);
			return yield* signInOnPage(host, authorization, PASSWORD, stays);
		}),
		focused: () => focusNow,
		hasPassword: () => givePassword(host, "Ada", PASSWORD),
		keptInTheBrowser: () => Effect.sync(() => JSON.stringify({ ...localStorage })),
		leavesAndReturns: Effect.fnUntraced(function* () {
			story.tell("Ada goes to another page of the app and comes back with Back");
			const page = yield* Effect.fromNullishOr(state.page);
			yield* page.leavesAndReturns;
			return page.text();
		}),
		leavesTheBrowser: () => {
			story.tell("Ada switches to another program");
			return Effect.acquireRelease(
				Effect.sync(() => {
					const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
					document.dispatchEvent(new Event("visibilitychange"));
					return hidden;
				}),
				(hidden) => Effect.sync(() => hidden.mockRestore()),
			);
		},
		makesAnotherToken: (name: string) => {
			story.tell(`Ada stays on the page and makes one for ${name}`);
			return namesToken(state, name);
		},
		makesToken: Effect.fnUntraced(function* (name: string) {
			story.tell(`Ada opens her tokens and makes one for ${name}`);
			yield* opensPage({ host, state }, "Ada", "/tokens", story.tell);
			return yield* namesToken(state, name);
		}),
		// React tells it in the corner of the page, and Effect UI below the button.
		notice: () => Effect.sync(() => document.querySelector("[data-notice] p, [aria-label=Notices] p, main [role=alert]")?.textContent),
		opens: Effect.fnUntraced(function* (change?: keyof typeof CHANGES) {
			story.tell(`${state.person} opens the page with ${change ?? "the request as the program made it"}`);
			const address = new URL(state.address);
			if (change !== undefined) {
				CHANGES[change](address);
			}
			return yield* opensPage({ host, state }, state.person, `${address.pathname}${address.search}`, story.tell);
		}),
		opensConnectedApps: Effect.fnUntraced(function* () {
			story.tell("Ada opens her connected apps");
			return (yield* opensPage({ host, state }, "Ada", "/connected-apps", story.tell)).replace(host.baseUrl, "https://notes.test");
		}),
		presses: Effect.fnUntraced(function* (name: string) {
			const page = yield* Effect.fromNullishOr(state.page);
			yield* page.click({ name, role: "button" });
			yield* page.settle();
			return page.text();
		}),
		registersToSkipTheQuestion: () => registerUnasked(host),
		reopensTokens: () => {
			story.tell("Ada opens her tokens again");
			return opensPage({ host, state }, "Ada", "/tokens", story.tell);
		},
		timePasses: (time: Duration.Input) => TestClock.adjust(time),
		toolsOfProgram: Effect.fnUntraced(function* () {
			const answeredAt = window.location.href;
			yield* closesBrowser(state);
			const refusal = new URL(answeredAt).searchParams.get("error");
			if (state.finish === undefined || refusal !== null) {
				return refusal;
			}
			const { token } = yield* state.finish(answeredAt);
			return yield* listTools(yield* connect(`${host.baseUrl}/mcp`, { authorization: `Bearer ${token}` }));
		}),
		windowAboveCloses: Effect.fnUntraced(function* () {
			story.tell("a window that lay over the page closes");
			window.dispatchEvent(new FocusEvent("focus"));
			yield* (yield* Effect.fromNullishOr(state.page)).settle();
		}),
	}),
});

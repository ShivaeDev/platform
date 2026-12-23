import { DateTime, type Duration, Effect } from "effect";
import { TestClock } from "effect/testing";
import { vi } from "vitest";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { withControlledDate } from "@shivaedev/test-story/server/adapters/withControlledDate.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { startHost } from "#test/McpHost.ts";
import { connect, listTools } from "#test/mcpClient.ts";
import { openConsentPage } from "#test/openConsentPage.tsx";
import { postgres, testDatabase } from "#test/postgres.ts";
import { type ClientKind, consentAddress, startSignIn } from "#test/signInClient.ts";

const CHANGES = {
	"another address for her answer": (address: URL) => address.searchParams.set("redirect_uri", "https://elsewhere.test/callback"),
	"no request": (address: URL) => {
		address.search = "";
	},
};

const start = Effect.fnUntraced(function* () {
	const state: {
		address: URL;
		finish: Effect.Success<ReturnType<typeof startSignIn>>["finish"] | undefined;
		page: Effect.Success<ReturnType<typeof openConsentPage>> | undefined;
	} = { address: new URL("http://localhost/consent"), finish: undefined, page: undefined };
	return { host: yield* startHost("public"), state };
});

export const consentStory = storyKit({
	around: <A, E, R>(effect: Effect.Effect<A, E, R>) => withIsolatedDatabase(withControlledDate(effect)),
	clock: DateTime.makeUnsafe("2026-01-01T00:00:00Z"),
	create: start,
	inspect: ({ state }) => ({ address: state.address.href }),
	layer: postgres,
	name: "an app's consent page",
	runIf: testDatabase,
	stages: [],
	verbs: ({ host, state }, story) => {
		function page() {
			if (state.page === undefined) {
				throw new Error("Nobody has opened the page yet");
			}
			return state.page;
		}
		return {
			asks: Effect.fnUntraced(function* (kind: ClientKind = {}) {
				story.tell(`a program asks to use the app as Ada: ${JSON.stringify(kind)}`);
				const { authorization, finish } = yield* startSignIn(host, kind);
				state.address = yield* consentAddress(host, "Ada", authorization);
				state.finish = finish;
			}),
			opens: Effect.fnUntraced(function* (change?: keyof typeof CHANGES) {
				story.tell(`Ada opens the page with ${change ?? "the request as the program made it"}`);
				const address = new URL(state.address);
				if (change !== undefined) {
					CHANGES[change](address);
				}
				state.page = yield* openConsentPage(host, "Ada", `${address.pathname}${address.search}`, story.tell);
				yield* state.page.settle();
				return state.page.text();
			}),
			passes: (time: Duration.Input) => TestClock.adjust(time),
			presses: Effect.fnUntraced(function* (name: string) {
				yield* page().click({ name, role: "button" });
				yield* page().settle();
				return page().text();
			}),
			// The program runs outside the browser, so it does not send its calls through the page.
			toolsOfProgram: Effect.fnUntraced(function* () {
				const answeredAt = window.location.href;
				vi.unstubAllGlobals();
				const refusal = new URL(answeredAt).searchParams.get("error");
				if (state.finish === undefined || refusal !== null) {
					return refusal;
				}
				const { token } = yield* state.finish(answeredAt);
				return yield* listTools(yield* connect(`${host.baseUrl}/mcp`, { authorization: `Bearer ${token}` }));
			}),
		};
	},
});

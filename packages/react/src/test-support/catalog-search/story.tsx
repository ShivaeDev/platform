import { Deferred, Effect, Queue } from "effect";
import { TestClock } from "effect/testing";
import { isClientIdle } from "@shivaedev/contract/clientActivity.ts";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { CatalogSearch } from "#test/catalog-search/CatalogSearch.tsx";
import { type CatalogClient, connect } from "#test/catalog-search/connect.ts";
import { openHost } from "#test/catalog-search/openHost.ts";
import { screenKit } from "#test/screenKit.ts";
import { storyRuntime } from "#test/storyRuntime.ts";

type Host = Effect.Success<typeof openHost>;

interface Open {
	readonly client: CatalogClient;
	held: { readonly text: string; readonly timedOut: Deferred.Deferred<void> };
	readonly host: Host;
	readonly view: Rendered;
}

interface State {
	open?: Open;
}

function opened(state: State) {
	if (!state.open) {
		throw new Error("The search screen is not open");
	}
	return state.open;
}

function receive(state: State) {
	const open = opened(state);
	return Effect.map(Queue.take(open.host.searched), (held) => {
		open.held = held;
	});
}

function settledOn(state: State, name: string) {
	return until(opened(state).client.activity, isClientIdle, { name });
}

function busy(state: State, name: string) {
	return until(opened(state).client.activity, (activity) => !isClientIdle(activity), { name });
}

export const catalogSearch = storyKit(
	screenKit(
		"web search over an outside catalog",
		(): State => ({}),
		(state, screen) => ({
			catalogTimesOut: () =>
				screen.act(`the catalog times out the search for ${JSON.stringify(opened(state).held.text)}`, () =>
					Deferred.succeed(opened(state).held.timedOut, undefined).pipe(Effect.andThen(settledOn(state, "the search's failure settled"))),
				),
			failureShown: () => Effect.sync(() => opened(state).view.container.querySelector("[role=alert]")?.textContent ?? "no failure"),
			retryStarts: () =>
				screen.act("the search is retried on its backoff and the catalog holds it", () =>
					TestClock.adjust("2 seconds").pipe(Effect.andThen(receive(state)), Effect.andThen(busy(state, "the retry in flight"))),
				),
			searched: (text: string) =>
				screen
					.driver(opened(state).view.container)
					.enter({ name: "Search", role: "textbox" }, text)
					.pipe(Effect.andThen(screen.act(`the catalog receives the search for ${JSON.stringify(text)}`, () => receive(state)))),
			searching: () => Effect.sync(() => (opened(state).view.container.querySelector("[role=status]") === null ? "idle" : "searching")),
			secondsPass: (seconds: number) => screen.act(`${seconds} seconds pass`, () => TestClock.adjust(`${seconds} seconds`)),
		}),
	),
);

export function searchInFlight() {
	return catalogSearch.trait("screen", "a search screen whose first search the catalog is answering", function* ({ screen, state }) {
		const host = yield* openHost;
		const client = connect(host.url, yield* storyRuntime);
		const view = yield* screen.open(<CatalogSearch client={client} />);
		state.open = { client, held: yield* Queue.take(host.searched), host, view };
		screen.tell('the catalog receives the search for "lamp"');
	});
}

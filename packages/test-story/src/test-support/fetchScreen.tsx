import { Effect, Fiber, Option, Stream } from "effect";
import { render } from "#client/adapters/react.ts";
import { reactAct } from "#client/reactAct.ts";
import { domFetch } from "#server/domFetch.ts";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { domHost } from "#test/domHost.ts";
import { FetchPage } from "#test/FetchPage.tsx";

export const fetchScreen = storyKit({
	*create() {
		const requests = new Map(
			["first", "second"].map((name) => [
				name,
				{ answered: Promise.withResolvers<void>(), arrived: Promise.withResolvers<void>(), response: Promise.withResolvers<void>() },
			]),
		);
		const url = yield* domHost(async (request, response) => {
			const name = (request.url ?? "").slice(1);
			const held = requests.get(name);
			if (held === undefined) {
				throw new Error(`Unknown request ${name}`);
			}
			held.arrived.resolve();
			await held.response.promise;
			response.end(name);
		});
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				for (const held of requests.values()) {
					held.response.resolve();
				}
			}),
		);
		const fetch = yield* domFetch(url);
		const view = yield* render(
			<FetchPage answered={(name) => requests.get(name)?.answered.resolve()} controller={new AbortController()} fetch={fetch} />,
		);
		return { fetch, requests, view };
	},
	inspect: ({ view }) => ({ text: view.container.textContent }),
	name: "document fetch screen",
	stages: [],
	verbs: ({ fetch, requests, view }, story) => {
		const driver = screenDriver({ act: reactAct, pending: fetch.pending, root: view.container, tell: story.tell });
		function request(name: string) {
			const held = requests.get(name);
			if (held === undefined) {
				throw new Error(`Unknown request ${name}`);
			}
			return held;
		}
		return {
			cancel: () =>
				driver.click({ name: "Cancel first", role: "button" }).pipe(Effect.andThen(Effect.promise(() => request("first").answered.promise))),
			load: (name: string) =>
				driver.click({ name: `Load ${name}`, role: "button" }).pipe(Effect.andThen(Effect.promise(() => request(name).arrived.promise))),
			release: (name: string) =>
				Effect.promise(async () => {
					request(name).response.resolve();
					await request(name).answered.promise;
				}),
			requests: () => Stream.runHead(fetch.pending).pipe(Effect.map((busy) => (Option.getOrElse(busy, () => false) ? "requests pending" : "idle"))),
			startsSettling: Effect.fnUntraced(function* () {
				const fiber = yield* driver.settle().pipe(Effect.forkScoped({ startImmediately: true }));
				return { finish: Fiber.join(fiber), state: () => Effect.sync(() => (fiber.pollUnsafe() === undefined ? "waiting" : "settled")) };
			}),
			text: () => Effect.sync(() => driver.text("output")),
		};
	},
});

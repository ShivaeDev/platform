import { Deferred, Effect, Fiber, PubSub } from "effect";
import { createElement } from "react";
import { activityScreenSignal, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "#client/reactAct.ts";
import { browserReads } from "#server/browserReads.ts";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { ReadPage, readPageHost } from "#test/readPageHost.ts";
import { readPageTransport } from "#test/readPageTransport.ts";
import { makePageClient, ReadPageView } from "#test/readPageView.ts";

export const readPage = storyKit({
	clock: "test",
	*create() {
		const { url, held, opened } = yield* readPageHost;
		const openings = yield* PubSub.subscribe(opened);
		const transport = readPageTransport(url);
		const observed = yield* browserReads({ contracts: [ReadPage], protocol: transport.protocol });
		const client = makePageClient(url, observed.protocol);
		const view = yield* render(createElement(ReadPageView, { client }));
		const screen = screenDriver({
			act: reactAct,
			activity: activityScreenSignal(clientActivity(client)),
			root: view.container,
			tell: () => undefined,
		});
		yield* screen.settle();
		yield* PubSub.take(openings);
		return {
			held,
			observed,
			openings,
			screen,
			socketAddresses: transport.addresses,
			socketUrl: () => url.replace(/^http/u, "ws"),
		};
	},
	inspect: ({ observed, screen }) => ({ subscriptions: observed.subscriptions(), text: screen.text("main") }),
	name: "browser reads",
	stages: [],
	verbs: ({ held, openings, observed, screen, socketAddresses, socketUrl }, story) => ({
		...observed,
		failSecondPage: () => {
			story.tell("the second subscription dies on the server");
			return Deferred.succeed(held, "defect");
		},
		openPrivatePage: () => {
			story.tell("the page opens a private live read");
			return screen.click({ name: "Open private page", role: "button" }).pipe(Effect.andThen(PubSub.take(openings)));
		},
		openSecondPage: () => {
			story.tell("the page opens a second live read");
			return screen.click({ name: "Open second page", role: "button" }).pipe(Effect.andThen(PubSub.take(openings)));
		},
		socketAddresses,
		socketUrl,
		startWaiting: () =>
			Effect.gen(function* () {
				story.tell("wait for every subscription opening to answer, be refused or close");
				const waiter = yield* observed.waitForSubscriptions.pipe(Effect.forkScoped({ startImmediately: true }));
				return { finish: Fiber.join(waiter), state: Effect.sync(() => (waiter.pollUnsafe() === undefined ? "waiting" : "settled")) };
			}),
	}),
});

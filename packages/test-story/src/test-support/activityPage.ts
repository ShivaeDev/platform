import { Deferred, Effect, Fiber, Queue, Stream } from "effect";
import { createElement } from "react";
import { activityScreenSignal, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { render } from "#client/adapters/react.ts";
import { reactAct } from "#client/reactAct.ts";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { ActivityPageView, activityPageClient } from "#test/activityPageView.ts";
import { readPageHost } from "#test/readPageHost.ts";

export const activityPage = storyKit({
	clock: "test",
	*create() {
		const host = yield* readPageHost;
		const client = activityPageClient(host.url);
		const view = yield* render(createElement(ActivityPageView, { client }));
		const raw = yield* client.client;
		const writer = yield* activityPageClient(host.url).client;
		return { client, host, raw, view, writer };
	},
	inspect: ({ client, view }) => ({ activity: Effect.runSync(clientActivity(client).current), text: view.container.textContent }),
	name: "client activity screen",
	stages: [],
	verbs: ({ client, raw, host, view, writer }, story) => {
		const pending = activityScreenSignal(clientActivity(client));
		const driver = screenDriver({ act: reactAct, activity: pending, root: view.container, tell: story.tell });
		return {
			...driver,
			closePage: () => view.unmount,
			holdRefresh: () => Effect.sync(host.holdRead),
			readMissing: () => raw["page.get"]({ id: 99 }).pipe(Effect.match({ onFailure: (error) => error._tag, onSuccess: (title) => title })),
			refreshStarted: () => Effect.promise(() => reactAct(() => Effect.runPromise(Queue.take(host.reading)))),
			releaseRefresh: () => Effect.sync(host.releaseRead),
			releaseSecondPage: () => Deferred.succeed(host.held, "hint"),
			retitledUnannounced: (title: string) => {
				story.tell(`the page is retitled ${JSON.stringify(title)} on the server, and no live update announces it`);
				return Effect.sync(() => host.retitle(title));
			},
			saved: () => Effect.sync(() => driver.text("[data-saved]")),
			secondTitle: () => Effect.sync(() => driver.text("[data-second]")),
			startRead: () =>
				Effect.gen(function* () {
					const fiber = yield* raw["page.get"]({ id: 1 }).pipe(Effect.forkScoped({ startImmediately: true }));
					return { cancel: Fiber.interrupt(fiber) };
				}),
			startSettling: () =>
				Effect.gen(function* () {
					const observing = yield* Deferred.make<void>();
					const observed = Object.assign(pending.pipe(Stream.tap(() => Deferred.succeed(observing, undefined))), { current: pending.current });
					const settling = screenDriver({ act: reactAct, pending: observed, root: view.container, tell: story.tell });
					const fiber = yield* settling.settle().pipe(Effect.forkScoped({ startImmediately: true }));
					yield* Effect.raceFirst(Deferred.await(observing), Fiber.join(fiber));
					return { finish: Fiber.join(fiber), state: Effect.sync(() => (fiber.pollUnsafe() === undefined ? "waiting" : "settled")) };
				}),
			title: () => Effect.sync(() => driver.text("output")),
			writeElsewhere: (title: string) => writer["page.write"]({ id: 1, title }),
		};
	},
});

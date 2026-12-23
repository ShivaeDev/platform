import { DateTime, Effect, Schema } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { screenDriver } from "#server/screenDriver.ts";
import { storyKit } from "#server/storyKit.ts";
import { TimestampReadout } from "#test/TimestampReadout.ts";
import { timestampHost } from "#test/timestampHost.ts";
import { timestampScreen } from "#test/timestampScreen.ts";

export const clockApp = storyKit({
	clock: DateTime.makeUnsafe("2026-03-08T07:00:00.000Z"),
	*create() {
		const host = yield* timestampHost;
		const context = yield* Effect.context<never>();
		const root = document.createElement("main");
		document.body.append(root);
		const screen = timestampScreen(root, host.url, Effect.runPromiseWith(context));
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				screen.close();
				root.remove();
			}),
		);
		return { ...host, root, screen };
	},
	name: "clock app",
	stages: [],
	verbs: ({ root, screen, url }, story) => {
		const driver = screenDriver({ pending: screen.pending, root, tell: story.tell });
		function iso(instant: string | number) {
			return DateTime.formatIso(DateTime.makeUnsafe(instant));
		}
		function hostReadout() {
			return Effect.promise(async () => {
				story.tell("read the application's HTTP timestamp readout");
				const response = await fetch(url);
				return Schema.decodeUnknownSync(TimestampReadout)(await response.json());
			});
		}
		return {
			aDayPasses: () => TestClock.adjust("1 day"),
			hostInstants: () =>
				Effect.map(hostReadout(), ({ createdAt, hostAt, workerAt }) => ({ createdAt: iso(createdAt), hostAt: iso(hostAt), workerAt: iso(workerAt) })),
			runsTimestampJob: () => Effect.andThen(driver.click("button"), driver.settle()),
			shownDays: () => Effect.sync(() => ["#host", "#worker", "#screen"].map((readout) => driver.text(readout))),
		};
	},
});

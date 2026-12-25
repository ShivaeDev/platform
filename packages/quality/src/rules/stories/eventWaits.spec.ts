import { waitOnEvents } from "#rules/stories/waitOnEvents.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const POLLED_STORY = `import { expect, vi } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const kit = storyKit({});

kit.it("polls", [], function* () {
	yield* Effect.promise(() => vi.waitFor(() => expect(attempts()).toBe(3)));
});
`;

const SHOP = {
	"package.json": '{ "name": "shop", "workspaces": ["packages/*"] }',
	"packages/orders/package.json": '{ "name": "@shop/orders", "imports": { "#test/*": "./src/test-support/*" } }',
	"packages/orders/src/plain.test.ts": `import { Effect } from "effect";
import { it } from "vitest";

it.effect("is no story", () => Effect.sleep("1 second"));
`,
	"packages/orders/src/runtime.ts": `import "./test-support/worker.ts";

setInterval(checkOrders, 1000);
`,
	"packages/orders/src/shipping.spec.ts": `import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { expect, vi } from "vitest";
import { orders } from "#test/orders.ts";
import type { Settled } from "#test/unused.ts";

orders.it("an order ships on the next day", [], function* ({ dayPasses, orderPlaced, status }) {
	yield* orderPlaced();
	yield* Effect.sleep("50 millis"); // reported: Settle on the engine's own signal through a kit verb
	yield* Effect.promise(() => vi.waitFor(() => expect(status()).toBe("packed"))); // reported
	yield* dayPasses();
	yield* TestClock.adjust("1 day"); // reported
	yield* TestClock.setTime(0); // reported
	vi.useFakeTimers(); // reported
	vi.advanceTimersByTime(1000); // reported
	vi.setSystemTime(0); // reported
	vi.runAllTimers(); // reported
	yield* Effect.promise(() => vi.waitUntil(() => status() === "shipped")); // reported
	yield* page.waitFor("#shipped");
	yield* stock.adjust(3);
});
`,
	"packages/orders/src/test-support/clock.ts": `import { Clock, DateTime, Effect } from "effect";
import { TestClock } from "effect/testing";
import { setTimeout as sleep } from "node:timers/promises";
import { vi } from "vitest";

export const noon = DateTime.makeUnsafe("2026-10-17T12:00:00.000Z");
export const present = Effect.runSync(DateTime.now); // reported
export const tomorrow = Effect.runSync(DateTime.now.pipe(Effect.map(DateTime.add({ days: 1 })))); // reported
export const millis = () => Effect.runPromise(Clock.currentTimeMillis); // reported
export const unsafe = DateTime.nowUnsafe(); // reported
export const storyDay = Effect.map(DateTime.now, DateTime.formatIsoDate);
export const parsed = Effect.runSync(Effect.succeed(noon));
export const placedAt = new Date("2026-10-17T12:34:56.000Z");
export const seen = new Set();
export const dayPasses = () => TestClock.adjust("1 day");
export const now = Clock.currentTimeMillis;
export const minutePasses = () => vi.advanceTimersByTime(60_000);
export const packs = () => vi.waitFor(() => packed()); // reported
export const stamp = () => Date.now(); // reported
export const today = () => new Date(); // reported
export const started = performance.now(); // reported
export const pause = () => sleep(10); // reported
export const nextFrame = (draw: () => void) => requestAnimationFrame(draw); // reported
export const poll = (check: () => void) => globalThis.setInterval(check, 10); // reported
export const animated = (draw: () => void) => window.setTimeout(draw, 10); // reported
export const later = (worker) =>
	new Promise((resolve, reject) => {
		worker.on("error", reject);
		setTimeout(() => resolve("later"), 10); // reported
	});
export const closed = (worker) =>
	new Promise((resolve, reject) => {
		worker.on("close", resolve);
		setTimeout(() => reject(new Error("The worker did not close")), 10_000);
	});
`,
	"packages/orders/src/test-support/lazy.ts": `import { Effect } from "effect";
import { orders } from "./orders.ts";

export const settle = (story: typeof orders) => Effect.sleep("1 second"); // reported
`,
	"packages/orders/src/test-support/orders.ts": `import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { dayPasses } from "./clock.ts";
import * as shipping from "./shipping.ts";
import "../runtime.ts";

export const orders = storyKit({ verbs: () => ({ dayPasses, ...shipping, exports: () => import("./lazy.ts") }) });
`,
	"packages/orders/src/test-support/shipping.ts": `import { Deferred, Effect, Fiber, Queue, Stream } from "effect";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";

export function* waitsForTheEngine({ done, events, idle, parcels, queue, readState }) {
	yield* Deferred.await(done).pipe(Effect.timeout("1 second"));
	yield* Queue.take(queue).pipe(Effect.repeat({ until: (event) => event === "shipped" }));
	yield* Effect.repeat(Queue.take(queue), { until: (event) => event === "shipped" });
	yield* events.pipe(Stream.take(1), Stream.runCollect);
	while ((yield* readState()) !== "shipped") {
		yield* Fiber.join(idle);
	}
	while ((yield* readState()) !== "shipped") {
		yield* untilTimer("1 second");
	}
	while ((yield* readState()) !== "shipped") {
		yield* Deferred.await(idle);
	}
	while (parcels.length > 0) {
		parcels.pop();
	}
}

export function* waitsOnTime({ queue, readState }) {
	yield* Effect.raceFirst(Queue.take(queue), Effect.sleep("50 millis")); // reported
	yield* Effect.repeat(readState(), { until: (state) => state === "shipped" }); // reported
	yield* readState().pipe(Effect.repeat({ until: (state) => state === "shipped" })); // reported
	while ((yield* readState()) !== "shipped") { // reported
		yield* Effect.yieldNow;
	}
	while (!(yield* readState())) {
		yield* Effect.sleep("10 millis"); // reported
	}
}

export function finished(worker) {
	return new Promise((resolve, reject) => {
		const deadline = setTimeout(() => {
			worker.kill();
			reject(new Error("The worker did not finish"));
		}, 10_000);
		worker.on("exit", resolve);
	});
}
`,
	"packages/orders/src/test-support/unused.ts": `import { Effect } from "effect";

export interface Settled {}
export const settle = Effect.sleep("1 second");
`,
	"packages/orders/src/test-support/worker.ts": `import { Effect } from "effect";

export const started = Effect.sleep("1 second"); // reported
`,
	"packages/test/package.json": '{ "name": "@shivaedev/test" }',
	"packages/test/src/polling.spec.ts": POLLED_STORY,
};

ruleStory.it(
	"a story and the test support it runs wait for the engine's own events, never for time to pass",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(waitOnEvents);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);

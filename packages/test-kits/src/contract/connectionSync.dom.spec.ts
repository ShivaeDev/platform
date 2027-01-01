import { Effect, Fiber } from "effect";
import { expect } from "vitest";
import { screenConnections } from "#test/screenConnections.ts";

screenConnections.it(
	"after a second session connects, the screen's sync shows another viewer's write on the second session's screen",
	[],
	function* ({ connects, otherViewerWrites, shown, sync }) {
		yield* connects("alice");
		yield* connects("bob");
		expect(yield* shown()).toBe("First");

		yield* otherViewerWrites("Second");
		yield* sync();

		expect(yield* shown()).toBe("Second");
	},
);

screenConnections.it(
	"a session that ends while the screen syncs leaves the screen that comes after it, and later syncs have nothing to wait for",
	[],
	function* ({ connects, holdsRepliesTo, sessionEnds, shown, sync }) {
		yield* connects("alice");
		const reply = yield* holdsRepliesTo("platform.liveSync.request");
		const synced = yield* Effect.forkScoped(sync(), { startImmediately: true });
		yield* reply.arrives;

		sessionEnds();
		yield* Fiber.join(synced);

		expect(yield* shown()).toBe("");
		yield* sync();
	},
);

screenConnections.it(
	"a connection that drops while the screen syncs, before the app lets go of it, leaves the sync to the next one",
	[],
	function* ({ connects, connectsAgain, holdsRepliesTo, otherViewerWrites, shown, sync }) {
		yield* connects("alice");
		const reply = yield* holdsRepliesTo("platform.liveSync.request");
		yield* otherViewerWrites("Second");
		const synced = yield* Effect.forkScoped(sync(), { startImmediately: true });
		yield* reply.arrives;

		connectsAgain();
		yield* reply.delivers;
		yield* Fiber.join(synced);

		expect(yield* shown()).toBe("Second");
	},
);

screenConnections.it(
	"when the person comes back to the page, the screen settles with a write it had no news of",
	[],
	function* ({ comesBack, connects, otherViewerWritesUnannounced, shown }) {
		yield* connects("alice");
		otherViewerWritesUnannounced("Second");
		expect(yield* shown()).toBe("First");

		yield* comesBack();

		expect(yield* shown()).toBe("Second");
	},
);

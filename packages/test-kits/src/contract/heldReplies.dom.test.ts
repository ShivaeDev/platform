import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { screenConnections } from "#test/screenConnections.ts";

screenConnections.it(
	"a command whose reply is held is saved, and the screen settles with everything but that reply",
	[],
	function* ({ connects, holdsRepliesTo, hosted, sends }) {
		yield* connects("alice");
		const reply = yield* holdsRepliesTo("board.write");

		const written = yield* sends("write", "Second");
		yield* reply.arrives;
		const renamed = yield* sends("rename", "Friday");
		yield* outcomes([
			["the host", () => hosted(), "Second"],
			["the held command", () => written(), "waiting for its reply"],
			["another command", () => renamed(), "done"],
		]);

		yield* reply.delivers;
		const again = yield* sends("write", "Third");
		yield* outcomes([
			["the held command", () => written(), "done"],
			["the next one", () => again(), "done"],
		]);
	},
);

screenConnections.it(
	"the screen shows what another viewer wrote only once the held live updates arrive, and then the latest",
	[],
	function* ({ connects, holdsRepliesTo, otherViewerWrites, shown, sync }) {
		yield* connects("alice");
		const updates = yield* holdsRepliesTo("board.$changes");

		yield* otherViewerWrites("Second");
		yield* updates.arrives;
		yield* otherViewerWrites("Third");
		yield* outcomes([["while the updates are held", () => shown(), "First"]]);

		yield* updates.delivers;
		yield* sync();
		yield* outcomes([["after they arrive", () => shown(), "Third"]]);
	},
);

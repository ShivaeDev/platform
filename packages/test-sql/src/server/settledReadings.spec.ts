import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { aliceConnected, observation } from "#test/observation.ts";

observation.it("a wait does not accept a reading that changes back", [], function* ({ sessionsSeen, waitForNoSessions }) {
	const outcome = yield* waitForNoSessions({ afterFirstRead: "bob connects", within: "500 millis" });

	yield* outcomes([
		["the wait", outcome, expect.stringMatching(/^failed with Timed out after 500ms /u)],
		["sessions seen", () => sessionsSeen(), ["no sessions", "one session"]],
	]);
});

observation.it("a wait goes on while the story's own clock stands still", [aliceConnected], function* ({ sessionsSeen, waitForNoSessions }) {
	const outcome = yield* waitForNoSessions({ afterFirstRead: "alice's session closes" });

	yield* outcomes([
		["the wait", outcome, "settled on no sessions"],
		["sessions seen", () => sessionsSeen(), ["one session", "no sessions"]],
	]);
});

observation.it("a wait that never settles says what it waited for and what it saw last", [aliceConnected], function* ({ waitForNoSessions }) {
	expect(yield* waitForNoSessions({ clock: "test", every: "1 minute", within: "2 minutes" })).toBe(
		"failed with Timed out after 2m waiting for every session to close: 2 reads, last value 1",
	);
});

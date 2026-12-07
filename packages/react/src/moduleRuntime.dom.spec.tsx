import { expect } from "vitest";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

sessionApps.it(
	"a module screen that owns no operation reads time through the connection's runtime, so it follows the story's test clock",
	[openedAt("/clock", "alice", { site: "a clock page that reads no contract" })],
	function* ({ clock, minutePasses }) {
		expect(yield* clock()).toBe("00:00");

		yield* minutePasses();

		expect(yield* clock()).toBe("00:01");
	},
);

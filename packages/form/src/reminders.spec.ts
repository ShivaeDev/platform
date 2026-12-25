import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { reminders } from "#test/reminders.ts";

reminders.it("a reminder shows the time on her own clock and keeps it when she saves it again", [], function* ({ savesAgain }) {
	yield* outcomes([
		["in summer", () => savesAgain("2026-07-01T07:30:00.000Z"), { saved: "2026-07-01T07:30:00.000Z", shown: "2026-07-01T09:30", until: null }],
		["in winter", () => savesAgain("2026-12-01T08:30:00.000Z"), { saved: "2026-12-01T08:30:00.000Z", shown: "2026-12-01T09:30", until: null }],
	]);
});

import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const COMMENTS = "Somebody writes on your note";
const REMINDERS = "Reminders";

nativeShell.it(
	"on Android, alice turns a kind on in the app's own list, and once she turned it off there she finds it off in the settings too",
	[installed("Android", { login: "alice" })],
	function* ({ choices, opensLink, personAnswers, turns }) {
		yield* opensLink("com.example.notes://reminders", "open");
		const before = yield* choices();
		yield* turns(REMINDERS);
		yield* personAnswers("allows");
		const allowed = yield* choices();
		yield* turns(REMINDERS);
		yield* opensLink("com.example.notes://settings", "open");

		yield* outcomes([
			["choices before", before, { [REMINDERS]: "false" }],
			["choices once allowed", allowed, { [REMINDERS]: "true" }],
			["choices in the settings", () => choices(), { [COMMENTS]: "false", [REMINDERS]: "false" }],
		]);
	},
);

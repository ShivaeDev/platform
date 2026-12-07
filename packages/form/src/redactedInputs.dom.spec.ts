import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { redactedScreen } from "#test/redactedScreen.ts";

redactedScreen.it(
	"a typed password shows as text in its input while the form holds it Redacted and the handler receives it Redacted",
	[],
	function* ({ enter, held, saved, shown, submit }) {
		yield* enter("password", "hunter2");
		yield* enter("token", "abc123");

		yield* submit();

		yield* outcomes([
			["password input", () => shown("password"), "hunter2"],
			["password state", () => held("password"), '{"label":null,"redacted":"<redacted>","value":"hunter2"}'],
			["token state", () => held("token"), '{"label":"token","redacted":"<redacted:token>","value":"abc123"}'],
			[
				"save",
				() => saved(),
				'{"password":{"label":null,"redacted":"<redacted>","value":"hunter2"},"token":{"label":"token","redacted":"<redacted:token>","value":"abc123"}}',
			],
		]);
	},
);

redactedScreen.it("a blank Redacted password displays its schema feedback and refuses to save", [], function* ({ message, saved, submit }) {
	yield* submit();

	yield* outcomes([
		["password feedback", () => message("password"), "Expected a valid value"],
		["save", () => saved(), "unsaved"],
	]);
});

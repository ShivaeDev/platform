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
				'{"password":{"label":null,"redacted":"<redacted>","value":"hunter2"},"pin":{"label":null,"redacted":"<redacted>","value":""},"token":{"label":"token","redacted":"<redacted:token>","value":"abc123"}}',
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

redactedScreen.it(
	"a nested Redacted pin bound through useFieldAt shows as text while the form and the save hold it Redacted",
	[],
	function* ({ enter, held, saved, shown, submit }) {
		yield* enter("password", "hunter2");
		yield* enter("vault.pin", "4711");

		yield* submit();

		yield* outcomes([
			["pin input", () => shown("vault.pin"), "4711"],
			["pin state", () => held("vault.pin"), '{"label":null,"redacted":"<redacted>","value":"4711"}'],
			[
				"save",
				() => saved(),
				'{"password":{"label":null,"redacted":"<redacted>","value":"hunter2"},"pin":{"label":null,"redacted":"<redacted>","value":"4711"},"token":{"label":"token","redacted":"<redacted:token>","value":""}}',
			],
		]);
	},
);

redactedScreen.it(
	"an optional Redacted field shows as text in its input while the form and the save hold it Redacted",
	[],
	function* ({ enter, held, saved, shown, submit }) {
		yield* enter("password", "hunter2");
		yield* enter("recovery", "r3c0very");

		yield* submit();

		yield* outcomes([
			["recovery input", () => shown("recovery"), "r3c0very"],
			["recovery state", () => held("recovery"), '{"label":null,"redacted":"<redacted>","value":"r3c0very"}'],
			[
				"recovery saved",
				() => saved(),
				'{"password":{"label":null,"redacted":"<redacted>","value":"hunter2"},"pin":{"label":null,"redacted":"<redacted>","value":""},"token":{"label":"token","redacted":"<redacted:token>","value":""},"recovery":{"label":null,"redacted":"<redacted>","value":"r3c0very"}}',
			],
		]);
	},
);

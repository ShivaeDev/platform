import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { livesIn } from "#test/app/preferenceTraits.ts";
import { app, capturesPreferences, deviceIn, passwordMember, signedIn } from "#test/app/story.ts";

const DEFAULTS = { dayStart: "00:00", locale: "en", pastZones: [], timezone: "UTC", units: "metric" } as const;
const CHOSEN = { locale: "de-DE", timezone: "Europe/Berlin", units: "imperial" } as const;
const REFUSED = "failed with unauthorized";

app.it(
	"alice's first sign-in from the phone app passes its auth preflight and stores the phone's timezone and locale, and bob keeps the defaults",
	[capturesPreferences, deviceIn("Asia/Tokyo"), passwordMember("alice", "bob")],
	function* ({ deviceLocale, preferencesOf, shellPreflight, shellSignsIn }) {
		const locale = deviceLocale();
		yield* outcomes([["alice, before", () => preferencesOf({ cookie: "alice" }), DEFAULTS]]);

		yield* shellSignsIn("alice");

		yield* outcomes([
			[
				"sign-in preflight",
				() => shellPreflight("/api/auth/sign-in/email"),
				"granted for content-type, x-platform-account-locale, x-platform-account-timezone",
			],
			["alice", () => preferencesOf({ cookie: "alice" }), { dayStart: "00:00", locale, pastZones: [], timezone: "Asia/Tokyo", units: "metric" }],
			["bob", () => preferencesOf({ cookie: "bob" }), DEFAULTS],
		]);
	},
);

app.it(
	"a sign-in that sent no timezone is made up for when the app first reads the session",
	[capturesPreferences, deviceIn("Asia/Tokyo"), passwordMember("alice")],
	function* ({ deviceLocale, preferencesOf, shellChecksSession, shellHolds }) {
		const locale = deviceLocale();
		shellHolds("alice");

		yield* outcomes([
			["alice, before", () => preferencesOf({ cookie: "alice" }), DEFAULTS],
			["the session", () => shellChecksSession(), "alice"],
			["alice", () => preferencesOf({ cookie: "alice" }), { dayStart: "00:00", locale, pastZones: [], timezone: "Asia/Tokyo", units: "metric" }],
		]);
	},
);

app.it(
	"what alice chose stays through her next sign-in and the next session read",
	[capturesPreferences, deviceIn("Asia/Tokyo"), passwordMember("alice"), livesIn({ alice: "America/New_York" })],
	function* ({ preferencesOf, savesPreferences, shellChecksSession, shellSignsIn }) {
		yield* outcomes([
			["alice saves", () => savesPreferences({ cookie: "alice" }, CHOSEN), "saved"],
			["alice", () => preferencesOf({ cookie: "alice" }), CHOSEN],
		]);

		yield* shellSignsIn("alice");

		yield* outcomes([
			["the session", () => shellChecksSession(), "alice"],
			["alice, after all of it", () => preferencesOf({ cookie: "alice" }), CHOSEN],
		]);
	},
);

app.it(
	"alice's open page follows the timezone she saves, and bob's page is not read again for it",
	[signedIn("alice", "bob")],
	function* ({ follows, movesTo, nextUpdate }) {
		yield* follows({ cookie: "alice" }, "preferences", "alice's preferences");
		yield* follows({ cookie: "bob" }, "preferences", "bob's preferences");

		yield* movesTo("alice", "Asia/Tokyo");
		yield* outcomes([["alice's page, after her first save", () => nextUpdate("alice's preferences"), "Asia/Tokyo"]]);
		yield* movesTo("alice", "Europe/Berlin");
		yield* outcomes([["alice's page, after her second", () => nextUpdate("alice's preferences"), "Europe/Berlin"]]);
		yield* movesTo("bob", "America/New_York");
		yield* outcomes([["the first news on bob's page", () => nextUpdate("bob's preferences"), "America/New_York"]]);
	},
);

app.it("a stranger can neither read nor save account preferences", [signedIn("alice")], function* ({ preferencesOf, savesPreferences }) {
	yield* outcomes([
		["read", () => preferencesOf({}), REFUSED],
		["save", () => savesPreferences({}, CHOSEN), REFUSED],
	]);
});

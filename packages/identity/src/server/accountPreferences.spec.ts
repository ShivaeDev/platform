import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { livesIn } from "#test/app/preferenceTraits.ts";
import { app, capturesPreferences, deviceIn, passwordMember, signedIn } from "#test/app/story.ts";

const DEFAULTS = { locale: "en", pastZones: [], timezone: "UTC", units: "metric" } as const;
const CHOSEN = { locale: "de-DE", timezone: "Europe/Berlin", units: "imperial" } as const;
const REFUSED = "failed with unauthorized";

app.it(
	"alice's first sign-in from the phone app passes its auth preflight and stores the phone's timezone and locale, and bob keeps the defaults",
	[capturesPreferences, deviceIn("Asia/Tokyo"), passwordMember("alice", "bob")],
	function* ({ deviceLocale, preferencesOf, shellPreflight, shellSignsIn }) {
		const locale = yield* deviceLocale();
		yield* outcomes([["alice, before", () => preferencesOf({ cookie: "alice" }), DEFAULTS]]);

		yield* shellSignsIn("alice");

		yield* outcomes([
			[
				"sign-in preflight",
				() => shellPreflight("/api/auth/sign-in/email"),
				"granted for content-type, x-platform-account-locale, x-platform-account-timezone",
			],
			["alice", () => preferencesOf({ cookie: "alice" }), { locale, pastZones: [], timezone: "Asia/Tokyo", units: "metric" }],
			["bob", () => preferencesOf({ cookie: "bob" }), DEFAULTS],
		]);
	},
);

app.it(
	"a sign-in that sent no timezone is made up for when the app first reads the session",
	[capturesPreferences, deviceIn("Asia/Tokyo"), passwordMember("alice")],
	function* ({ deviceLocale, preferencesOf, shellChecksSession, shellHolds }) {
		const locale = yield* deviceLocale();
		yield* shellHolds("alice");

		yield* outcomes([
			["alice, before", () => preferencesOf({ cookie: "alice" }), DEFAULTS],
			["the session", () => shellChecksSession(), "alice"],
			["alice", () => preferencesOf({ cookie: "alice" }), { locale, pastZones: [], timezone: "Asia/Tokyo", units: "metric" }],
		]);
	},
);

app.it(
	"what alice chose stays through her next sign-in, the next session read and a page that reports its browser",
	[capturesPreferences, deviceIn("Asia/Tokyo"), passwordMember("alice"), livesIn({ alice: "America/New_York" })],
	function* ({ preferencesOf, reportsBrowser, savesPreferences, shellChecksSession, shellSignsIn }) {
		yield* outcomes([
			["alice saves", () => savesPreferences({ cookie: "alice" }, CHOSEN), "saved"],
			["alice", () => preferencesOf({ cookie: "alice" }), CHOSEN],
		]);

		yield* shellSignsIn("alice");

		yield* outcomes([
			["the session", () => shellChecksSession(), "alice"],
			["the page", () => reportsBrowser({ cookie: "alice" }, { locale: "fr-FR", timezone: "Europe/Paris", units: "metric" }), "taken"],
			["alice, after all of it", () => preferencesOf({ cookie: "alice" }), CHOSEN],
		]);
	},
);

app.it(
	"a stranger can neither read, save nor report account preferences",
	[signedIn("alice")],
	function* ({ preferencesOf, reportsBrowser, savesPreferences }) {
		yield* outcomes([
			["read", () => preferencesOf({}), REFUSED],
			["save", () => savesPreferences({}, CHOSEN), REFUSED],
			["report", () => reportsBrowser({}, CHOSEN), REFUSED],
		]);
	},
);

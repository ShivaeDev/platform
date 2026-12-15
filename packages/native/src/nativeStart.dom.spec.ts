import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const SITE = "https://notes.example.com";

for (const system of ["Android", "iOS"] as const) {
	nativeShell.it(
		`on ${system}, alice signs in once and is still signed in when the phone has ended the app`,
		[installed(system, { account: "alice" })],
		function* ({ closesAndReopens, heading, keepsLogin, notes, signsIn }) {
			yield* signsIn("alice");
			expect(yield* heading()).toBe("Your notes");

			yield* closesAndReopens();

			yield* outcomes([
				["heading", () => heading(), "Your notes"],
				["notes", () => notes(), ["Buy milk"]],
				["login kept", () => keepsLogin(), true],
			]);
		},
	);

	nativeShell.it(
		`on ${system}, signing out removes the login from the phone, so the app opens signed out`,
		[installed(system, { login: "alice" })],
		function* ({ click, closesAndReopens, heading, keepsLogin }) {
			expect(yield* heading()).toBe("Your notes");

			yield* click("Sign out");
			yield* closesAndReopens();

			yield* outcomes([
				["heading", () => heading(), "Sign in"],
				["login kept", () => keepsLogin(), false],
			]);
		},
	);

	nativeShell.it(
		`the host answers the ${system} page of an app its auth declares`,
		[installed(system, { opened: false })],
		function* ({ pageReachesHost }) {
			expect(yield* pageReachesHost()).toBe("answered 200");
		},
	);

	nativeShell.it(
		`the host refuses the ${system} page of an app its auth does not declare`,
		[installed(system, { hostDeclares: "another app", opened: false })],
		function* ({ pageReachesHost }) {
			expect(yield* pageReachesHost()).toBe("refused");
		},
	);
}

nativeShell.it(
	"coming back after the host revoked alice's sessions shows sign-in and removes her login from the phone",
	[installed("Android", { login: "alice" })],
	function* ({ heading, keepsLogin, resumes, revokesSessions, sees }) {
		expect(yield* heading()).toBe("Your notes");

		yield* revokesSessions("alice");
		yield* resumes();
		yield* sees("Sign in");

		expect(yield* keepsLogin()).toBe(false);
	},
);

nativeShell.it(
	"a session check that was sent before alice signed in and answers after it leaves her signed in",
	[installed("Android", { account: "alice" })],
	function* ({ closesAndReopens, heading, keepsLogin, resumesOnSlowNetwork, signsIn, slowAnswerArrives }) {
		yield* resumesOnSlowNetwork();
		yield* signsIn("alice");

		yield* slowAnswerArrives();

		yield* outcomes([
			["heading", () => heading(), "Your notes"],
			["login kept", () => keepsLogin(), true],
		]);
		yield* closesAndReopens();
		expect(yield* heading()).toBe("Your notes");
	},
);

nativeShell.it(
	"a note another device adds appears in the open app over the socket the stored login opened",
	[installed("iOS", { login: "alice" })],
	function* ({ notes, otherDeviceAdds }) {
		expect(yield* notes()).toStrictEqual(["Buy milk"]);

		yield* otherDeviceAdds("Call the plumber");

		expect(yield* notes()).toStrictEqual(["Buy milk", "Call the plumber"]);
	},
);

nativeShell.it(
	"coming back to the app shows a note whose news never reached the phone",
	[installed("Android", { login: "alice" })],
	function* ({ notes, otherDeviceAddsUnannounced, resumes }) {
		yield* otherDeviceAddsUnannounced("Call the plumber");
		expect(yield* notes()).toStrictEqual(["Buy milk"]);

		yield* resumes();

		expect(yield* notes()).toStrictEqual(["Buy milk", "Call the plumber"]);
	},
);

nativeShell.it(
	"an error right after signing in reaches the host from alice's session, though one just before it came from nobody",
	[installed("Android", { account: "alice" })],
	function* ({ pageFails, reportsFromSession, signsIn }) {
		yield* pageFails("Cannot read the mail address");
		expect(yield* reportsFromSession()).toStrictEqual([]);

		yield* signsIn("alice");
		yield* pageFails("Cannot open the note");

		expect(yield* reportsFromSession()).toStrictEqual(["Cannot open the note"]);
	},
);

for (const [plugin, message] of [
	["app", "The phone's App plugin did not answer"],
	["storage", "The phone's secure storage did not answer"],
] as const) {
	nativeShell.it(
		`a phone whose ${plugin} plugin stays silent fails the start after ten seconds, and the next start opens the app with alice's login`,
		[installed("iOS", { login: "alice", opened: false })],
		function* ({ canStart, canStartDuringSilence, listening, sees, silenceEnds, silences }) {
			yield* silences(plugin);
			expect(yield* canStartDuringSilence()).toBe(message);

			yield* silenceEnds();
			yield* outcomes([
				["listening to after the late answers", () => listening(), []],
				["next start", () => canStart(), "started"],
			]);
			yield* sees("Your notes");
			expect(yield* listening()).toStrictEqual(["appUrlOpen", "backButton", "resume"]);
		},
	);
}

nativeShell.it(
	"silent system bars do not hold up the start",
	[installed("iOS", { login: "alice", opened: false })],
	function* ({ canStart, sees, silences }) {
		yield* silences("bars");

		expect(yield* canStart()).toBe("started");
		yield* sees("Your notes");
	},
);

nativeShell.it(
	"a login whose key the phone lost is given up after three seconds, so the app starts signed out and takes a new sign-in",
	[installed("Android", { account: "bob", login: "alice", opened: false })],
	function* ({ canStartWithinSeconds, closesAndReopens, heading, keepsLogin, sees, signsIn, spoilsLogin }) {
		yield* spoilsLogin();

		expect(yield* canStartWithinSeconds(3.25)).toBe("started");
		yield* sees("Sign in");
		expect(yield* keepsLogin()).toBe(false);

		yield* signsIn("bob");
		yield* closesAndReopens();
		expect(yield* heading()).toBe("Your notes");
	},
);

nativeShell.it(
	"a login whose key the phone lost is given up on a phone that takes its time for each refusal",
	[installed("Android", { login: "alice", opened: false })],
	function* ({ canStartWithSlowStorage, keepsLogin, sees, spoilsLogin }) {
		yield* spoilsLogin();

		expect(yield* canStartWithSlowStorage()).toBe("started");

		yield* sees("Sign in");
		expect(yield* keepsLogin()).toBe(false);
	},
);

nativeShell.it(
	"a login that a busy phone refuses to read for almost three seconds is kept",
	[installed("Android", { login: "alice", opened: false })],
	function* ({ canStartWithinSeconds, locksStorage, sees }) {
		yield* locksStorage(true);

		expect(yield* canStartWithinSeconds(3, locksStorage(false))).toBe("started");

		yield* sees("Your notes");
	},
);

nativeShell.it(
	"a phone that refuses to read and to remove the login gets a typed failure and keeps the login for the next start",
	[installed("Android", { login: "alice", opened: false })],
	function* ({ canStart, canStartWithinSeconds, locksStorage, sees }) {
		yield* locksStorage(true);
		expect(yield* canStartWithinSeconds(3.25)).toBe("The phone's secure storage did not answer");

		yield* locksStorage(false);
		expect(yield* canStart()).toBe("started");
		yield* sees("Your notes");
	},
);

nativeShell.it(
	"an app that starts while the iPhone is locked keeps the login it cannot see, and opens it when the person comes back",
	[installed("iOS", { login: "alice", opened: false })],
	function* ({ canStart, keepsLogin, locksStorage, resumes, sees }) {
		yield* locksStorage(true);
		expect(yield* canStart()).toBe("started");
		yield* sees("Sign in");
		expect(yield* keepsLogin()).toBe(true);

		yield* locksStorage(false);
		yield* resumes();

		yield* sees("Your notes");
	},
);

for (const system of ["Android", "iOS"] as const) {
	nativeShell.it(
		`on ${system}, deleting the app ends alice's login, so the app installed again opens signed out`,
		[installed(system, { login: "alice" })],
		function* ({ heading, keepsLogin, reinstalls }) {
			expect(yield* heading()).toBe("Your notes");

			yield* reinstalls();

			yield* outcomes([
				["heading", () => heading(), "Sign in"],
				["login kept", () => keepsLogin(), false],
			]);
		},
	);
}

nativeShell.it(
	"the stored login neither syncs nor moves to another phone",
	[installed("iOS", { account: "alice" })],
	function* ({ keepsLogin, loginLeavesPhone, signsIn }) {
		yield* signsIn("alice");

		yield* outcomes([
			["login kept", () => keepsLogin(), true],
			["leaves the phone", () => loginLeavesPhone(), false],
		]);
	},
);

nativeShell.it(
	"an app that ends stops listening to the phone and takes back the name of its host",
	[installed("Android", { login: "alice" })],
	function* ({ closes, hostNamed, listening }) {
		yield* outcomes([
			["listening to", () => listening(), ["appUrlOpen", "backButton", "resume"]],
			["host", () => hostNamed(), SITE],
		]);

		yield* closes();

		yield* outcomes([
			["listening to", () => listening(), []],
			["host", () => hostNamed(), undefined],
		]);
	},
);

nativeShell.it(
	"the phone's page in a browser gets a typed failure instead of keeping a login there",
	[installed("Android", { opened: false })],
	function* ({ canStartInBrowser }) {
		expect(yield* canStartInBrowser()).toContain("runs outside it");
	},
);

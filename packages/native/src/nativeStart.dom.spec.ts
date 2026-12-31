import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

for (const system of ["Android", "iOS"] as const) {
	nativeShell.it(
		`on ${system}, alice is still signed in when the phone has ended the app, until she signs out or deletes the app`,
		[installed(system, { account: "alice" })],
		function* ({ click, closesAndReopens, heading, keepsLogin, loginLeavesPhone, notes, reinstalls, signsIn }) {
			yield* signsIn("alice");
			yield* closesAndReopens();
			yield* outcomes([
				["heading", () => heading(), "Your notes"],
				["notes", () => notes(), ["Buy milk"]],
				["login kept", () => keepsLogin(), true],
				["login syncs or moves to another phone", () => loginLeavesPhone(), false],
			]);

			yield* click("Sign out");
			expect(yield* keepsLogin()).toBe(false);
			yield* closesAndReopens();
			expect(yield* heading()).toBe("Sign in");

			yield* signsIn("alice");
			yield* reinstalls();
			yield* outcomes([
				["heading", () => heading(), "Sign in"],
				["login kept", () => keepsLogin(), false],
			]);
		},
	);
}

nativeShell.it(
	"the host refuses the page of an app its auth does not declare",
	[installed("Android", { hostDeclares: "another app", opened: false })],
	function* ({ pageReachesHost }) {
		expect(yield* pageReachesHost()).toBe("refused");
	},
);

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
	"a note from another device appears in the open app, and one whose news never arrived when she comes back to it",
	[installed("iOS", { login: "alice" })],
	function* ({ notes, otherDeviceAdds, otherDeviceAddsUnannounced, resumes }) {
		yield* otherDeviceAdds("Call the plumber");
		expect(yield* notes()).toStrictEqual(["Buy milk", "Call the plumber"]);

		yield* otherDeviceAddsUnannounced("Water the fern");
		expect(yield* notes()).toStrictEqual(["Buy milk", "Call the plumber"]);
		yield* resumes();

		expect(yield* notes()).toStrictEqual(["Buy milk", "Call the plumber", "Water the fern"]);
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

nativeShell.it(
	"the traces of alice's session reach the host from the phone",
	[installed("iOS", { login: "alice" })],
	function* ({ tracesArriveOnSignOut }) {
		expect(yield* tracesArriveOnSignOut()).toBe(true);
	},
);

nativeShell.it(
	"a phone whose plugin stays silent fails the start after ten seconds, and a later start replaces the failure screen with alice's notes",
	[installed("iOS", { login: "alice", opened: false })],
	function* ({ canStart, canStartDuringSilence, heading, listening, sees, silenceEnds, silences }) {
		yield* silences("app");
		expect(yield* canStartDuringSilence()).toBe("The phone's App plugin did not answer");
		yield* silenceEnds();
		yield* silences("storage");
		expect(yield* canStartDuringSilence()).toBe("The phone's secure storage did not answer");
		yield* silenceEnds();

		yield* outcomes([
			["screen after the failure", () => heading(), "Notes could not start"],
			["listening to after the late answers", () => listening(), []],
			["next start", () => canStart(), "started"],
		]);
		yield* sees("Your notes");
		expect(yield* listening()).toStrictEqual(["appUrlOpen", "appUrlOpen", "backButton", "resume"]);
	},
);

nativeShell.it(
	"a person whose phone does not answer reads that the app could not open, and opens it with Try again",
	[installed("iOS", { login: "alice", opened: false, retries: true })],
	function* ({ canStartDuringSilence, click, findsText, sees, silenceEnds, silences }) {
		yield* silences("storage");
		yield* canStartDuringSilence();
		yield* findsText(/^The app could not open/u);

		yield* silenceEnds();
		yield* click("Try again");
		yield* sees("Your notes");
	},
);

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

nativeShell.it(
	"the phone's page in a browser gets a typed failure instead of keeping a login there",
	[installed("Android", { opened: false })],
	function* ({ canStartInBrowser }) {
		expect(yield* canStartInBrowser()).toContain("runs outside it");
	},
);

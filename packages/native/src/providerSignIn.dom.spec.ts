import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, nativeShell } from "#test/shell/story.ts";

const cases = [
	["Android", "open"],
	["Android", "ended"],
	["iOS", "open"],
] as const;

for (const [system, app] of cases) {
	nativeShell.it(
		`on ${system}, dana signs in with Google in the phone's browser and comes back to an app that is ${app === "ended" ? "no longer running" : "open"}`,
		[installed(system)],
		function* ({ closesAndReopens, heading, keepsLogin, loginLeavesPhone, signsInWithGoogle }) {
			yield* signsInWithGoogle("dana", app);
			yield* outcomes([
				["heading", () => heading(), "Your notes"],
				["login kept", () => keepsLogin(), true],
				["login syncs or moves to another phone", () => loginLeavesPhone(), false],
			]);

			yield* closesAndReopens();
			expect(yield* heading()).toBe("Your notes");
		},
	);
}

nativeShell.it(
	"dana closes Google's page and signs in with it at the second try",
	[installed("iOS")],
	function* ({ closesGooglesPage, heading, signsInWithGoogle }) {
		yield* closesGooglesPage();
		expect(yield* heading()).toBe("Sign in");

		yield* signsInWithGoogle("dana");
		expect(yield* heading()).toBe("Your notes");
	},
);

nativeShell.it(
	"alice, whose address Google never confirmed, comes back to the app's sign-in page with the reason and without a login",
	[installed("iOS", { account: "alice" })],
	function* ({ keepsLogin, path, signsInWithGoogle }) {
		yield* signsInWithGoogle("alice");
		yield* outcomes([
			["path", () => path(), expect.stringMatching(/^\/sign-in\?error=account_not_linked/u)],
			["login kept", () => keepsLogin(), false],
		]);
	},
);

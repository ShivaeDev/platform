import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { developmentBuildFor, installed, nativeShell } from "#test/shell/story.ts";

for (const system of ["Android", "iOS"] as const) {
	nativeShell.it(
		`on ${system}, a development build signs in at its local host, hears from it at once and keeps the login for it`,
		[developmentBuildFor("http://localhost:3000"), installed(system, { account: "alice" })],
		function* ({ closesAndReopens, hostNamed, keepsLogin, notes, otherDeviceAdds, seesNote, signsIn }) {
			yield* signsIn("alice");

			yield* otherDeviceAdds("Written on the computer");
			yield* seesNote("Written on the computer");
			yield* outcomes([
				["host", () => hostNamed(), "http://localhost:3000"],
				["login kept", () => keepsLogin(), true],
			]);

			yield* closesAndReopens();
			expect(yield* notes()).toStrictEqual(["Buy milk", "Written on the computer"]);
		},
	);
}

nativeShell.it(
	"a link to the declared site leads to no page in a development build, and one with the app's own scheme does",
	[developmentBuildFor("http://localhost:3000"), installed("Android", { login: "alice" })],
	function* ({ heading, opensLink }) {
		yield* opensLink("https://notes.example.com/join/k7");
		expect(yield* heading()).toBe("Your notes");

		yield* opensLink("com.example.notes://settings");
		expect(yield* heading()).toBe("Settings");
	},
);

import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { developmentBuildFor, installed, nativeShell } from "#test/shell/story.ts";

const HOST = "http://localhost:3000";

nativeShell.it(
	"a development build signs in at its local host and hears from it at once, and no link to the declared site leads into it",
	[developmentBuildFor(HOST), installed("Android", { account: "alice" })],
	function* ({ closesAndReopens, heading, hostNamed, keepsLogin, notes, opensLink, otherDeviceAdds, findsText, signsIn }) {
		yield* signsIn("alice");
		yield* otherDeviceAdds("Written on the computer");
		yield* findsText("Written on the computer");
		yield* outcomes([
			["host", () => hostNamed(), HOST],
			["login kept", () => keepsLogin(), true],
		]);

		yield* closesAndReopens();
		expect(yield* notes()).toStrictEqual(["Buy milk", "Written on the computer"]);

		yield* opensLink("https://notes.example.com/join/k7", "open");
		expect(yield* heading()).toBe("Your notes");
		yield* opensLink("com.example.notes://settings", "open");
		expect(yield* heading()).toBe("Settings");
	},
);

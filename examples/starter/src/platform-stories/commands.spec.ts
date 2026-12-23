import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { machine } from "#platform-stories/test-support/machine.ts";

machine.it(
	"with nothing but .env.local, the commands of main.ts bring a new machine to a running app that its accounts can sign in to",
	[],
	function* ({ createsAdministrator, runs, signsIn, workerRuns }) {
		yield* outcomes([
			["setup", () => runs("setup"), "Databases ready: local_<unique> and specs_<unique>\n"],
			["migrate", () => runs("migrate"), expect.stringContaining("Migrations applied")],
			["seed", () => runs("seed"), expect.stringContaining("Demo user ready: user@demo.test")],
			["admin", () => createsAdministrator(), expect.stringContaining("Administrator ready: ada@example.test")],
			["start, for a seeded user", () => signsIn("user@demo.test", "local-demo-password"), { exitCode: 0, role: "user" }],
			["start, for the administrator", () => signsIn("ada@example.test", "story-password-123"), { exitCode: 0, role: "owner" }],
			["worker", () => workerRuns(), { exitCode: 0 }],
		]);
	},
	60_000,
);

machine.it("a setting of the shell wins over the same one in .env.local", [], function* ({ preparesOtherDatabase }) {
	expect(yield* preparesOtherDatabase()).toBe("Databases ready: other_<unique> and specs_<unique>\n");
});

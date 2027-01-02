import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { machine } from "#platform-stories/test-support/machine.ts";

machine.it(
	"with nothing but .env.local, the commands of main.ts bring a new machine to a running app that a seeded user can sign in to",
	[],
	function* ({ runs, signsIn, workerRuns }) {
		yield* outcomes([
			["setup", () => runs("setup"), "Databases ready: local_<unique> and specs_<unique>\n"],
			["seed", () => runs("seed"), expect.stringContaining("Demo user ready: user@demo.test")],
			["start", () => signsIn("user@demo.test", "local-demo-password"), { exitCode: 0, role: "user" }],
			["worker of an app that has one", () => workerRuns(), { exitCode: 0 }],
		]);
	},
	60_000,
);

machine.it("the seed refuses a database on another machine before anything connects to it", [], function* ({ seedsElsewhere }) {
	expect(yield* seedsElsewhere("db.example.com")).toContain("Demo seeding requires a local PostgreSQL database URL");
});

machine.it("a setting of the shell wins over the same one in .env.local", [], function* ({ preparesOtherDatabase }) {
	expect(yield* preparesOtherDatabase()).toBe("Databases ready: other_<unique> and specs_<unique>\n");
});

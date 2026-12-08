import { expect } from "vitest";
import { environment, processNodeEnvironment } from "#test/environment.ts";

const cases = [
	[undefined, "deployment"],
	["production", "deployment"],
	["staging", "deployment"],
	["", "deployment"],
	["Development", "deployment"],
	["development", "development"],
	["test", "test"],
] as const;

for (const [value, mode] of cases) {
	environment.it(
		`a process with ${value === undefined ? "no NODE_ENV" : `NODE_ENV=${JSON.stringify(value)}`} reads as ${mode}`,
		[processNodeEnvironment(value)],
		function* ({ processReads }) {
			expect(yield* processReads()).toStrictEqual({ deployment: mode === "deployment", mode });
		},
	);
}

environment.it("a Vitest process, which sets NODE_ENV=test, reads as test without a trait", [], function* ({ processReads }) {
	expect(yield* processReads()).toStrictEqual({ deployment: false, mode: "test" });
});

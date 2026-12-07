import { expect } from "vitest";
import { environment, nodeEnvironment } from "#test/environment.ts";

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
		`${value === undefined ? "no NODE_ENV" : `NODE_ENV=${JSON.stringify(value)}`} reads as ${mode}`,
		[nodeEnvironment(value)],
		function* ({ processReads }) {
			expect(yield* processReads()).toStrictEqual({ deployment: mode === "deployment", mode });
		},
	);
}

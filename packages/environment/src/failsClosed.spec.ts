import { expect } from "vitest";
import { environment, hostNodeEnvironment, processNodeEnvironment } from "#test/environment.ts";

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

environment.it("a host's own ConfigProvider without NODE_ENV reads the test process's mode", [], function* ({ processReads }) {
	expect(yield* processReads()).toStrictEqual({ deployment: false, mode: "test" });
});

environment.it("a host's own NODE_ENV=production leaves the test process a test", [hostNodeEnvironment("production")], function* ({ processReads }) {
	expect(yield* processReads()).toStrictEqual({ deployment: false, mode: "test" });
});

environment.it(
	"a host's own NODE_ENV=development leaves a process without NODE_ENV a deployment",
	[processNodeEnvironment(undefined), hostNodeEnvironment("development")],
	function* ({ processReads }) {
		expect(yield* processReads()).toStrictEqual({ deployment: true, mode: "deployment" });
	},
);

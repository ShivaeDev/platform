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

environment.it("a host whose own ConfigProvider leaves NODE_ENV out reads the test process's mode", [], function* ({ processReads }) {
	expect(yield* processReads()).toStrictEqual({ deployment: false, mode: "test" });
});

environment.it("a host's own NODE_ENV=production wins over the test process", [hostNodeEnvironment("production")], function* ({ processReads }) {
	expect(yield* processReads()).toStrictEqual({ deployment: true, mode: "deployment" });
});

environment.it(
	"a host's own NODE_ENV=staging in a process without NODE_ENV is a deployment",
	[processNodeEnvironment(undefined), hostNodeEnvironment("staging")],
	function* ({ processReads }) {
		expect(yield* processReads()).toStrictEqual({ deployment: true, mode: "deployment" });
	},
);

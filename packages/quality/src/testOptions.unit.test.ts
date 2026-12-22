import { ConfigProvider, Effect } from "effect";
import { describe, expect, it } from "vitest";
import { testProjects } from "#adapters/testProjects.ts";
import { TestOutput } from "#TestOutput.ts";

describe("testProjects", () => {
	for (const [workers, options] of [
		[5, {}],
		[130, { connectionBudget: 261, connectionsPerWorker: 2 }],
		[1, { connectionBudget: 10, connectionsPerWorker: 14 }],
		[4, { connectionBudget: 84, maxWorkers: 4 }],
	] as const) {
		it(`starts at most ${workers} workers for ${JSON.stringify(options)}`, () => {
			expect(testProjects(options).maxWorkers).toBe(workers);
		});
	}

	for (const [option, value] of [
		["connectionBudget", 0],
		["connectionsPerWorker", 1.5],
		["maxWorkers", -1],
	] as const) {
		it(`refuses ${option} ${value}`, () => {
			expect(() => testProjects({ [option]: value })).toThrow(`${option} must be a positive safe integer`);
		});
	}
});

describe("TestOutput", () => {
	for (const [ci, silent] of [
		["true", false],
		["", "passed-only"],
	] as const) {
		it(`silences ${JSON.stringify(silent)} when CI is ${JSON.stringify(ci)}`, () => {
			const layer = ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "CI": ci } }));
			expect(Effect.runSync(TestOutput.pipe(Effect.provide(TestOutput.layer), Effect.provide(layer)))).toStrictEqual({ silent });
		});
	}
});

import { describe, expect, it } from "vitest";
import { runtimeModeOf } from "#deployment.ts";

const cases = [
	["an unset NODE_ENV", undefined, "deployment"],
	["NODE_ENV=production", "production", "deployment"],
	["NODE_ENV=staging", "staging", "deployment"],
	["an empty NODE_ENV", "", "deployment"],
	["NODE_ENV=Development", "Development", "deployment"],
	["NODE_ENV=development", "development", "development"],
	["NODE_ENV=test", "test", "test"],
] as const;

describe("runtimeModeOf", () => {
	for (const [name, nodeEnvironment, mode] of cases) {
		it(`reads ${name} as ${mode}`, () => {
			expect(runtimeModeOf(nodeEnvironment)).toBe(mode);
		});
	}
});

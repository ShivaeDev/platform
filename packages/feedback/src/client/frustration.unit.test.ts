import { expect, it } from "vitest";
import { isFrustrated, type Press, pressesWith } from "#client/frustration.ts";

it.each<[string, readonly Press[], boolean]>([
	["four quick presses of one button", [0, 500, 1000, 1500].map((at) => ({ at, target: "print" })), true],
	["four presses over a quarter of a minute", [0, 5000, 10_000, 15_000].map((at) => ({ at, target: "print" })), false],
	["one press each of four things", ["print", "star", "title", "note"].map((target, at) => ({ at, target })), false],
])("%s", (_, presses, frustrated) => {
	const remembered = presses.reduce(pressesWith, []);

	expect(isFrustrated(remembered)).toBe(frustrated);
});

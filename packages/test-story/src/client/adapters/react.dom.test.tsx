import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { isolatedMounts, testing } from "#test/reactRendering.ts";

testing.it(
	"each render has its own atom registry, and a rerender keeps it",
	[isolatedMounts()],
	function* ({ registrySharing, relabel, resources, shown }) {
		yield* relabel("updated:");

		yield* outcomes([
			["registry sharing", () => registrySharing(), "isolated"],
			["first screen", () => shown("first"), "updated:1"],
			["second screen", () => shown("second"), "second:2"],
			["native resources", () => resources(), { acquired: 2, released: 0 }],
		]);
	},
);

testing.it(
	"unmounting a screen releases its own resources once",
	[isolatedMounts()],
	function* ({ attachment, closeFirst, closeSecond, resources, shown }) {
		yield* closeFirst();
		yield* closeFirst();

		yield* outcomes([
			["first mount", () => attachment("first"), "detached"],
			["first screen", () => shown("first"), ""],
			["released resources", () => resources(), { acquired: 2, released: 1 }],
			["second screen", () => shown("second"), "second:2"],
		]);

		yield* closeSecond();

		expect((yield* resources()).released).toBe(2);
	},
);

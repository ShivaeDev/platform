import { describe, expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { assetDocument } from "#test/assetDocument.ts";

// The second story reads what the first one left behind, because stories and files on a worker share one window, so the order is fixed.
describe("a story after one that left the window busy", { shuffle: false }, () => {
	assetDocument.it("leaves a loaded page and a running document request behind", [], function* ({ heading, leavesRequestRunning, loadsPage }) {
		yield* loadsPage();
		yield* leavesRequestRunning();

		yield* outcomes([["the heading", () => heading(), "Page with external assets"]]);
	});

	assetDocument.it(
		"starts the next story on a blank document at the environment's address with no document work running",
		[],
		function* ({ address, documentWork, heading }) {
			yield* outcomes([
				["the heading", () => heading(), "no heading"],
				["the address", () => address(), "http://localhost:3000/"],
				["the document work", () => documentWork(), "idle"],
			]);
		},
	);
});

assetDocument.it(
	"a document request that its stopped host refuses leaves no document work running",
	[],
	function* ({ documentWork, hostRefusesRequest }) {
		expect(yield* hostRefusesRequest()).toBe("refused");

		expect(yield* documentWork()).toBe("idle");
	},
);

assetDocument.it(
	"the next story gets its document although a late request from the story before is refused meanwhile",
	[],
	function* ({ nextDocument }) {
		expect(yield* nextDocument()).toBe("fresh");
	},
);

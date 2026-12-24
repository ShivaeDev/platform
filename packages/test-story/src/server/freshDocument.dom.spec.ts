import { describe, expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { assetDocument } from "#test/assetDocument.ts";

// The second story reads what the first one left behind, because stories and files on a worker share one window, so the order is fixed.
describe("a story after one that left the window busy", { shuffle: false }, () => {
	assetDocument.it(
		"loads a page without its external assets, and leaves a session, a draft, a wide window and a running request behind",
		[],
		function* ({ heading, leavesDraft, leavesRequestRunning, loadsPage, loggedErrors, receivedRequests, sitsAtComputer, stored, windowSize }) {
			yield* loadsPage();
			yield* leavesDraft();
			yield* sitsAtComputer();

			yield* outcomes([
				["the heading", () => heading(), "Page with external assets"],
				["the host's requests", () => receivedRequests(), ["GET /page"]],
				["the logged errors", () => loggedErrors(), []],
				["what the document stores", () => stored(), { cookies: "session=ada", draft: "Bread", tab: "list" }],
				["the window", () => windowSize(), "1440x900"],
			]);

			yield* leavesRequestRunning();
		},
	);

	assetDocument.it(
		"starts the next story on a blank document at the environment's address, in a phone's window, with nothing stored or running",
		[],
		function* ({ address, documentWork, heading, stored, windowSize }) {
			yield* outcomes([
				["the heading", () => heading(), "no heading"],
				["the address", () => address(), "http://localhost:3000/"],
				["the document work", () => documentWork(), "idle"],
				["what the document stores", () => stored(), { cookies: "", draft: null, tab: null }],
				["the window", () => windowSize(), "390x844"],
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

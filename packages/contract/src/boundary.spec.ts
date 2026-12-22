import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { boundaryStory } from "#test/boundaryStory.ts";

boundaryStory.it(
	"over HTTP, a query and a command answer with their result, their own declared rejection, or the application's wording for a defect",
	[],
	function* ({ call }) {
		const defect = "failed with internal server error: Notes unavailable";
		yield* outcomes([
			["a query's result", () => call("read", "success"), "a note"],
			["a query's rejection", () => call("read", "declared"), "failed with not found"],
			["a query's defect", () => call("read", "defect"), defect],
			["a command's result", () => call("save", "success"), "a note"],
			["a command's rejection", () => call("save", "declared"), "failed with conflict: Title is taken"],
			["a command's defect", () => call("save", "defect"), defect],
		]);
	},
);

boundaryStory.it(
	"a client made from the contract runs a query and a command over HTTP and keeps their results and declared rejections",
	[],
	function* ({ run }) {
		yield* outcomes([
			["a query's result", () => run("read", "success"), "a note"],
			["a query's rejection", () => run("read", "declared"), "failed with not found"],
			["a command's result", () => run("save", "success"), "a note"],
			["a command's rejection", () => run("save", "declared"), "failed with conflict: Title is taken"],
		]);
	},
);

boundaryStory.it(
	"a command a client made from the contract runs over HTTP counts as on the screen when its reply arrives",
	[],
	function* ({ saveSignals }) {
		expect(yield* saveSignals()).toStrictEqual(["sent", "accepted", "reflected"]);
	},
);

boundaryStory.it("the host boundary answers a forked stream's late defect after delivering its first note", [], function* ({ follow }) {
	expect(yield* follow("defect")).toStrictEqual({ ending: "failed with internal server error: Notes unavailable", notes: ["first note"] });
});

boundaryStory.it("an HTTP changes subscription says it needs the WebSocket protocol", [], function* ({ subscribeOverHttp }) {
	expect(yield* subscribeOverHttp()).toBe("failed with boundary.$changes needs the WebSocket protocol");
});

boundaryStory.it("the forked stream keeps its own declared rejection after delivering its first note over HTTP", [], function* ({ follow }) {
	expect(yield* follow("declared")).toStrictEqual({ ending: "failed with not found", notes: ["first note"] });
});

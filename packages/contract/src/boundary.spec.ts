import { expect } from "vitest";
import { boundaryStory } from "#test/boundaryStory.ts";

for (const operation of ["read", "save"] as const) {
	boundaryStory.it(`the host boundary answers ${operation}'s defect with the application's wording over HTTP`, [], function* ({ call }) {
		expect(yield* call(operation, "defect")).toBe("failed with internal server error: Notes unavailable");
	});
	boundaryStory.it(`the host boundary keeps ${operation}'s successful result over HTTP`, [], function* ({ call }) {
		expect(yield* call(operation, "success")).toBe("a note");
	});
}

for (const [operation, rejection] of [
	["read", "not found"],
	["save", "conflict: Title is taken"],
] as const) {
	boundaryStory.it(`a client made from the contract over HTTP runs ${operation} and returns its result`, [], function* ({ run }) {
		expect(yield* run(operation, "success")).toBe("a note");
	});
	boundaryStory.it(`a client made from the contract over HTTP runs ${operation} and keeps its declared rejection`, [], function* ({ run }) {
		expect(yield* run(operation, "declared")).toBe(`failed with ${rejection}`);
	});
}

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

for (const [operation, rejection] of [
	["read", "not found"],
	["save", "conflict: Title is taken"],
] as const) {
	boundaryStory.it(`the host boundary keeps ${operation}'s own declared rejection over HTTP`, [], function* ({ call }) {
		expect(yield* call(operation, "declared")).toBe(`failed with ${rejection}`);
	});
}

boundaryStory.it("the forked stream keeps its own declared rejection after delivering its first note over HTTP", [], function* ({ follow }) {
	expect(yield* follow("declared")).toStrictEqual({ ending: "failed with not found", notes: ["first note"] });
});

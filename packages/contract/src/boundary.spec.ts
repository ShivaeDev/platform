import { expect } from "vitest";
import { boundaryStory } from "#test/boundaryStory.ts";

for (const operation of ["read", "save"] as const) {
	for (const failure of ["unexpected", "defect", "undeclared"] as const) {
		boundaryStory.it(`one group boundary maps ${operation}'s ${failure} failure to its declared public message over HTTP`, [], function* ({ call }) {
			expect(yield* call(operation, failure)).toBe("failed with internal server error: Notes unavailable");
		});
	}
	boundaryStory.it(`the group boundary keeps ${operation}'s successful result over HTTP`, [], function* ({ call }) {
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

for (const failure of ["unexpected", "defect"] as const) {
	boundaryStory.it(`the group boundary maps a wrapped stream's late ${failure} failure after delivering its first note`, [], function* ({ follow }) {
		expect(yield* follow(failure)).toStrictEqual({ ending: "failed with internal server error: Notes unavailable", notes: ["first note"] });
	});
}

boundaryStory.it("an HTTP changes subscription says it needs the WebSocket protocol", [], function* ({ subscribeOverHttp }) {
	expect(yield* subscribeOverHttp()).toBe("failed with boundary.$changes needs the WebSocket protocol");
});

for (const [operation, rejection] of [
	["read", "not found"],
	["save", "conflict: Title is taken"],
] as const) {
	boundaryStory.it(`the group boundary keeps ${operation}'s own declared rejection over HTTP`, [], function* ({ call }) {
		expect(yield* call(operation, "declared")).toBe(`failed with ${rejection}`);
	});
}

boundaryStory.it("the wrapped stream keeps its own declared rejection after delivering its first note over HTTP", [], function* ({ follow }) {
	expect(yield* follow("declared")).toStrictEqual({ ending: "failed with not found", notes: ["first note"] });
});

boundaryStory.it("the wrapped stream masks another operation's rejection after delivering its first note over HTTP", [], function* ({ follow }) {
	expect(yield* follow("undeclared")).toStrictEqual({ ending: "failed with internal server error: Notes unavailable", notes: ["first note"] });
});

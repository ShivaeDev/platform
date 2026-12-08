import { expect } from "vitest";
import { browserServices, handlers } from "#test/handler-helpers/story.tsx";

handlers.it("a state initializer reads its time from the runtime Clock", [], function* ({ shown }) {
	expect(yield* shown("time")).toBe("123000");
});

handlers.it("a click reads the runtime Clock at invocation", [], function* ({ click, passes, shown }) {
	expect(yield* shown("stamp")).toBe("");
	yield* passes(2000);

	yield* click("Stamp");

	expect(yield* shown("stamp")).toBe("125000");
});

handlers.it("the client crypto layer runs a digest through a native action", [browserServices], function* ({ click, settle, shown }) {
	yield* click("Digest");
	yield* settle();

	expect(yield* shown("digest")).toBe("2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824");
});

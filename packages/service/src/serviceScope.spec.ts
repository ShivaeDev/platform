import { expect } from "@effect/vitest";
import { callOpensResource, ownerHoldsService, serviceBuilt, serviceStory } from "#test/serviceStory.ts";

serviceStory.it(
	"closing the caller's scope releases the resource its call opened there and not the initializer's",
	[serviceBuilt(), callOpensResource()],
	function* ({ closeCallerScope, released }) {
		expect(yield* released()).toStrictEqual([]);

		yield* closeCallerScope();

		expect(yield* released()).toStrictEqual(["the call's resource"]);
	},
);

serviceStory.it("closing the Layer's scope releases the initializer's resource", [serviceBuilt()], function* ({ closeLayer, released }) {
	expect(yield* released()).toStrictEqual([]);

	yield* closeLayer();

	expect(yield* released()).toStrictEqual(["the initializer's resource"]);
});

serviceStory.it(
	"interrupting the owner that provides the Layer releases the initializer's resource",
	[ownerHoldsService()],
	function* ({ interruptOwner, released }) {
		expect(yield* released()).toStrictEqual([]);

		yield* interruptOwner();

		expect(yield* released()).toStrictEqual(["the initializer's resource"]);
	},
);

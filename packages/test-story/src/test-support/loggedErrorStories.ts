import { expect } from "@effect/vitest";
import { Context, Data, Effect, Layer } from "effect";
import { logRecorder } from "#server/logRecorder.ts";
import { storyKit } from "#server/storyKit.ts";

class EmptyShelf extends Data.TaggedError("EmptyShelf")<{ readonly message: string }> {}

const shelves = Effect.fn("Shop.shelves")(function* (item: string) {
	return item === "bread" ? "sold" : yield* new EmptyShelf({ message: `the shelf has no ${item}` });
});

const openShop = Effect.gen(function* () {
	const { layer } = yield* logRecorder;
	return {
		buy: (item: string) =>
			shelves(item).pipe(
				Effect.tapCause((cause) => Effect.logError("Sale failed", cause)),
				Effect.catchTag("EmptyShelf", () => Effect.succeed("Something went wrong")),
				Effect.provide(layer),
			),
	};
});

// Built once for the file, as the host of an app's kit can be.
class Shop extends Context.Service<Shop, Effect.Success<typeof openShop>>()("@shivaedev/test-story/Shop") {
	static readonly layer = Layer.effect(Shop, openShop);
}

const shop = storyKit({
	*create() {
		return yield* Shop;
	},
	inspect: () => ({}),
	layer: Shop.layer,
	name: "shop",
	stages: [],
	verbs: ({ buy }) => ({ buy }),
});

shop.it("tells the customer only that something went wrong", [], function* ({ buy }) {
	expect(yield* buy("cake")).toBe("sold");
});

shop.it("fails without an error of the server", [], function* ({ buy }) {
	expect(yield* buy("bread")).toBe("given away");
});

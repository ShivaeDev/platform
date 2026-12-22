import { Effect } from "effect";
import { storyKit } from "#server/storyKit.ts";

const containedNode = storyKit({ clock: "test", create: () => ({}), name: "contained Node", outbound: {}, stages: [], verbs: () => ({}) });

containedNode.it("refuses an unrouted provider even when the application catches it", [], function* () {
	yield* Effect.promise(() => fetch("https://unrouted-provider.test/user").catch(() => undefined));
});

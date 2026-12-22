import { Effect } from "effect";
import { storyKit } from "#server/storyKit.ts";

const app = storyKit({ clock: "test", create: () => ({}), name: "app without fakes", stages: [], verbs: () => ({}) });

app.it("calls a provider without a fake", [], function* () {
	yield* Effect.promise(() => fetch("https://api.example.com/user").catch(() => undefined));
});

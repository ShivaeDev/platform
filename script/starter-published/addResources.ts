import { Effect } from "effect";
import { command } from "#package-check/io.ts";

// A hyphen, a reserved word and the name of the generated model class.
const RESOURCES = ["reading-lists", "class", "item"];

export const addResources = Effect.fn("Published.addResources")(function* (app: string, createApp: string) {
	yield* Effect.forEach(RESOURCES, (name) => command(app, createApp, ["resource", name]), { discard: true });
	for (const script of ["db:setup", "generate", "migrate"]) {
		yield* command(app, "pnpm", ["run", script]);
	}
});

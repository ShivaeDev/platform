import { enableCompileCache } from "node:module";
import { Effect } from "effect";
import { Command } from "effect/cli";

// The generator runs without Vite, so only this command loads it, and from the cache of compiled code that Node keeps.
const run = Effect.gen(function* () {
	yield* Effect.sync(() => enableCompileCache());
	const { developmentHosts } = yield* Effect.promise(() => import("#developmentHosts.ts"));
	return yield* developmentHosts;
});

export const devCommand = Command.make("dev", {}, () => run).pipe(
	Command.withDescription(
		"Prepare the local databases, apply the migrations and run Vite with the server and the worker of src/server/main.ts, and restart what a saved change reaches",
	),
);

import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, Layer, Predicate } from "effect";
import { FetchHttpClient } from "effect/http";
import { ChildProcessSpawner } from "effect/process";
import { finished } from "#test/finished.ts";
import { addPackage } from "#test/notesApp.ts";

export interface Pnpm {
	readonly asked: string[];
	offline: boolean;
}

const answerPnpm = Effect.fn("NativeStory.answerPnpm")(function* (root: string, { asked, offline }: Pnpm, args: readonly string[]) {
	asked.push(args.join(" "));
	if (offline) {
		return finished({ exitCode: 1, stderr: "", stdout: "ERR_PNPM_META_FETCH_FAIL" });
	}
	const names = args[0] === "add" ? args.slice(1).filter((arg) => !arg.startsWith("--")) : [];
	yield* Effect.forEach(names, (name) => addPackage(root, name.slice(0, name.lastIndexOf("@"))), { discard: true });
	return finished({ exitCode: 0, stderr: "", stdout: "" });
});

// This computer with a pnpm that takes packages from this repository's own install, and not from the network.
export function withStoryPnpm(root: string, pnpm: Pnpm) {
	const programs = Layer.effect(
		ChildProcessSpawner.ChildProcessSpawner,
		Effect.gen(function* () {
			const { spawn } = yield* ChildProcessSpawner.ChildProcessSpawner;
			const computer = yield* Effect.context<NodeServices.NodeServices>();
			return ChildProcessSpawner.make((command) =>
				command._tag === "StandardCommand" && command.command === "pnpm"
					? answerPnpm(root, pnpm, command.args.filter(Predicate.isString)).pipe(Effect.orDie, Effect.provide(computer))
					: spawn(command),
			);
		}),
	);
	return Layer.merge(FetchHttpClient.layer, programs).pipe(Layer.provideMerge(NodeServices.layer));
}

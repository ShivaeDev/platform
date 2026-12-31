import { Effect, Equal, Schema, Stream } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command } from "effect/ui";
import { sentNow } from "#ui/sentNow.ts";

// Lasts until the queries show what a command did, which without a connection is not before there is one again.
export class WaitBeforeShown extends Command.Service<WaitBeforeShown>()("WaitBeforeShown", {
	args: { command: Schema.String, input: Schema.Unknown },
}) {
	static readonly layer = this.toLayer(
		Effect.map(
			AtomRegistry.AtomRegistry,
			(registry) =>
				({ command, input }) =>
					AtomRegistry.toStream(registry, sentNow).pipe(
						Stream.filter((sent) => !sent.some((each) => each.command === command && Equal.equals(each.input, input))),
						Stream.runHead,
						Effect.asVoid,
					),
		),
	);
}

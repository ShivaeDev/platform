import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

// Lasts as long as somebody needs to read a refusal below the control. One who came second loses the row in the same moment, and the words with it, so
// the corner tells them where the control goes before that.
export class WaitBeforeRead extends Command.Service<WaitBeforeRead>()("WaitBeforeRead", { args: { unread: Schema.Any } }) {
	static readonly layer = this.toLayer(
		Effect.succeed(({ unread }: { readonly unread: Effect.Effect<void> }) => Effect.onInterrupt(Effect.sleep("3 seconds"), () => unread)),
	);
}

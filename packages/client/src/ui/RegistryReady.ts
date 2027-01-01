import { Effect } from "effect";
import { Command, UiSchema } from "effect/ui";

export const ReadyMessage = UiSchema.TaggedEnum({ Ready: {} });

// Resolves once somebody's own registry is there. A part that read a query before would read it in the page's registry, where nobody is signed
// in, or would show what the visitor before them had read.
export class RegistryReady extends Command.Service<RegistryReady>()("RegistryReady", { success: ReadyMessage }) {
	static readonly layer = this.toLayer(() => Effect.succeed(ReadyMessage.Ready()));
}

import type { AtomRegistry } from "effect/reactivity";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { SayWhatOnDoneGetsSuchAsIdString } from "#Composer.ts";
import { conversationView } from "#chat/conversationView.ts";
import type { ChatOptions } from "#chat/Options.ts";
import type { Drawn } from "#Drawn.ts";

// A conversation that somebody else keeps: its messages, what is happening and the field to write in. `name` is who the person writes to. The messages stand alone,
// because TypeScript learns nothing from options with a wrong name in them and would blame `mine`.
export function Chat<
	T extends { readonly id: string },
	M,
	A = SayWhatOnDoneGetsSuchAsIdString,
	Runs = never,
	const Draws extends Drawn<M, unknown> = never,
	const Above extends Drawn<M, unknown> = never,
	const Beside extends Drawn<M, unknown> = never,
	const Empty extends Drawn<M, unknown> = never,
	const Failure extends Drawn<M, unknown> = never,
>(
	h: Html.H<M>,
	name: string,
	messages: readonly T[],
	options: ChatOptions<T, M, A, Runs, Above, Beside, Empty, Failure>,
	draw: (message: NoInfer<T>) => Draws,
): View.Content<M, AtomRegistry.AtomRegistry | Runs | View.Requirements<Above | Beside | Draws | Empty | Failure>> {
	return conversationView(h, name, messages, options, draw, undefined);
}

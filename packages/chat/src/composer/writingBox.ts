import type { AtomRegistry } from "effect/reactivity";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import type { SendWithItsInput } from "@shivaedev/kit/pressing/Pressing.ts";
import type { ComposerOptions } from "#Composer.ts";
import { ComposerBox } from "#composer/Box.ts";
import { drawn } from "#Drawn.ts";

interface Around<Stops> {
	readonly arrived: readonly string[];
	readonly busy: boolean;
	readonly stops: SendWithItsInput<unknown, Stops> | undefined;
}

// The props of a component say nothing of what a command needs, so the type of this function does.
export function writingBox<M, A, Runs, Above, Beside, Stops>(
	h: Html.H<M>,
	words: string,
	{ above, beside, key, onDone, placeholder, runs, suggests = [], withoutText = false }: ComposerOptions<M, A, Runs, Above, Beside>,
	{ arrived, busy, stops }: Around<Stops>,
): View.Content<M, AtomRegistry.AtomRegistry | Runs | Stops | View.Requirements<Above | Beside>> {
	return trusted(
		ComposerBox(h, {
			key,
			onEmit: ({ value }) => trusted<M | undefined>(value),
			props: { arrived, busy, draft: key, onDone, placeholder, runs, stops, suggests, withoutText, words },
			slots: {
				above: h.div.class("chat-above").children(drawn<M>(above)),
				beside: h.div.class("chat-beside").children(drawn<M>(beside)),
			},
		}),
	);
}

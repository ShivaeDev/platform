import type { Html } from "effect/ui/html";
import type { ChatOptions } from "#chat/Options.ts";
import { drawn } from "#Drawn.ts";
import { Spot } from "#Spot.ts";

interface Rows<T> extends Pick<ChatOptions<T, never, never, never, never, never, never, never>, "group" | "mine"> {
	readonly draw: (message: T) => unknown;
	readonly name: string;
}

// How the message at a place looks and what stands in it.
export function rows<M, T extends { readonly id: string }>(h: Html.H<M>, messages: readonly T[], { draw, group, mine, name }: Rows<T>) {
	return (place: number) => {
		const message = messages[place];
		if (message === undefined) {
			return;
		}
		const before = messages[place - 1];
		const words = group?.(message);
		const heading = before !== undefined && group?.(before) === words ? undefined : words;
		const isMine = mine(message);
		const isAgain = before !== undefined && heading === undefined && mine(before) === isMine;
		return {
			children: [
				heading !== undefined && h.h2.class("chat-group").children(heading),
				h.span.class("kit-hidden").children(isMine ? "You: " : `${name}: `),
				Spot(h, message.id, () => h.div.class("chat-said").children(drawn<M>(draw(message)))),
			],
			id: message.id,
			look: `${isMine ? "chat-mine" : "chat-theirs"}${isAgain ? " chat-again" : ""}`,
		};
	};
}

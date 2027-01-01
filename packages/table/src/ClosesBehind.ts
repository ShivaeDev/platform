import { Effect, Stream } from "effect";
import { Mount } from "effect/ui";

// An open list lies over the table's head, so it closes once the keyboard has left it and its button.
export const ClosesBehind = Mount.makeStream("TableClosesBehind", {}, (node: HTMLElement) =>
	Stream.fromEventListener<FocusEvent>(node, "focusout").pipe(
		Stream.filter(({ relatedTarget }) => relatedTarget instanceof Node && !node.contains(relatedTarget)),
		Stream.tap(() => Effect.sync(() => node.querySelector<HTMLElement>(":popover-open")?.hidePopover())),
		Stream.drain,
	),
);

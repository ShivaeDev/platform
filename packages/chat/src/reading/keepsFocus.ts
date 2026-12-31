import { Effect } from "effect";
import { Component, Mount } from "effect/ui";

// A suggestion, "Try again" and the stop of a tool are gone once they are pressed. Who pressed one with the keyboard would then start again at the top of the
// page, so they stand in the field. A finger or a mouse has no place to lose, and a field with the focus brings up the keyboard of a phone.
export const keepsFocus = Mount.make("KeepsFocus", {}, (chat: HTMLElement) =>
	Effect.suspend(() => {
		let held: Element | null = null;
		let next = ".chat-field";
		function focused({ target }: FocusEvent) {
			held = target instanceof Element && target.matches(":focus-visible") ? target : null;
			// Who asks for older messages reads on up there.
			next = held?.parentElement?.matches(".chat-scroll") ? ".chat-scroll" : ".chat-field";
		}
		const gone = new MutationObserver(() => {
			if (held !== null && !held.isConnected && chat.isConnected) {
				held = null;
				if (document.activeElement === null || document.activeElement === document.body) {
					chat.querySelector<HTMLElement>(next)?.focus({ preventScroll: true });
				}
			}
		});
		return Effect.acquireUseRelease(
			Effect.sync(() => {
				chat.addEventListener("focusin", focused);
				gone.observe(chat, { childList: true, subtree: true });
			}),
			() => Effect.never,
			() =>
				Effect.sync(() => {
					chat.removeEventListener("focusin", focused);
					gone.disconnect();
				}),
		).pipe(Effect.as(Component.noop));
	}),
);

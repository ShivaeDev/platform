import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { ArrowUpIcon } from "@shivaedev/icon/ArrowUpIcon.ts";
import { SquareIcon } from "@shivaedev/icon/SquareIcon.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import { ComposerMessage } from "#composer/Message.ts";

type H = Html.H<ComposerMessage>;

export const ChatField = Html.ref("ChatField", "textarea");

// The keyboard of a phone has no Shift to hold, so its return begins a line, as in every other chat there, and the button sends.
export function hasFinger() {
	return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
}

export function suggestions(h: H, suggests: readonly string[]) {
	return h.ul
		.class("chat-suggests")
		.attr("aria-label", "Ask next")
		.children(
			suggests.map((text) =>
				h.li
					.class("chat-suggest")
					.key(text)
					.children(Button(h, text, { size: "sm", variant: "outline" }).on("click", ComposerMessage.Suggested({ text }))),
			),
		);
}

export function writingField(
	h: H,
	{ placeholder, text, words }: { readonly placeholder: string | undefined; readonly text: string; readonly words: string },
) {
	const field = h.textarea
		.ref(ChatField)
		.class("chat-field")
		.attrs({ "aria-label": words, enterkeyhint: "enter", placeholder: placeholder ?? words, rows: "1" })
		.value(text)
		.on("input", ({ value }) => ComposerMessage.Typed({ text: value }))
		.on(
			"keydown",
			({ composing, key, shift }) => (key === "Enter" && !shift && !composing && !hasFinger() ? ComposerMessage.Submitted() : undefined),
			{ preventDefault: true },
		);
	return h.div.class("chat-grows").attr("data-text", text).children(field);
}

export function stopButton(h: H) {
	return IconButton(h, "Stop", { icon: SquareIcon, variant: "default" }).key("stop").on("click", ComposerMessage.Stopped());
}

// A press on it leaves the focus in the field, because on a phone the keyboard would go.
export function sendButton(h: H, { disabled, isSending }: { readonly disabled: boolean; readonly isSending: boolean }) {
	return IconButton(h, "Send", { disabled, icon: ArrowUpIcon, variant: "default" })
		.key("send")
		.attr("aria-busy", isSending ? "true" : undefined)
		.on("mousedown", () => undefined, { preventDefault: "always" })
		.on("click", ComposerMessage.Submitted());
}

interface Box {
	readonly above: View.Outlet;
	readonly beside: View.Outlet;
	readonly end: View.Content<ComposerMessage>;
	readonly field: View.Content<ComposerMessage>;
}

export function box(h: H, { above, beside, end, field }: Box) {
	return h.div.class("chat-box").children(above, field, h.div.class("chat-bar").children(beside, end));
}

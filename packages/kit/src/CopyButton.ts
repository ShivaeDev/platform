import type { Html } from "effect/ui/html";
import { CheckIcon } from "@shivaedev/icon/CheckIcon.ts";
import { CopyIcon } from "@shivaedev/icon/CopyIcon.ts";
import { standsAs } from "#adapters/standsAs.ts";
import { type ButtonLook, buttonLook } from "#buttonLook.ts";
import { contents } from "#contents.ts";
import { type Copied, Copying } from "#copying/Copying.ts";
import { Selected } from "#copying/Selected.ts";
import { nameOf } from "#naming/nameOf.ts";
import { Textarea } from "#Textarea.ts";

export interface CopyButtonOptions extends ButtonLook {
	// Words, or an Effect that makes them on the press.
	readonly text: Copied;
}

// Says for a moment that it copied, and where the browser refuses, it shows the text to copy by hand.
export function CopyButton<M>(h: Html.H<M>, words: string, { text, ...look }: CopyButtonOptions) {
	const name = nameOf(h, { about: "", kind: "copy", said: typeof text === "string" ? text : "", words });
	return h.button
		.class("kit-button")
		.attrs({ type: "button", ...buttonLook(look) })
		.forward((drawn) =>
			standsAs(
				h,
				Copying(h, {
					props: { text },
					view: ({ button, byHand, failed, isCopied }) =>
						contents(h).children(
							button(drawn).children(isCopied ? [CheckIcon(h), "Copied"] : [CopyIcon(h), words]),
							h.span
								.class("kit-hidden")
								.attr("role", "status")
								.children(isCopied && "Copied"),
							failed !== null && h.p.class("kit-error").attr("role", "alert").children(failed),
							byHand !== null
								&& Textarea(h, words, { error: "Could not copy. The text is selected, so copy it yourself.", label: "hidden" })
									.attr("readonly", "")
									.onMount(Selected())
									.value(byHand),
						),
				}),
				name,
			),
		);
}

import type { Html } from "effect/ui/html";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { FeedbackForm } from "#client/ui/FeedbackForm.ts";

// What `feedbackPart` asks with. `loadAsking` brings it, so it is no part of an app's first page.
export function asksInDialog<M>(h: Html.H<M>, onClose: M) {
	return Dialog(h, "Send feedback", { onClose }, () => [FeedbackForm(h, { props: {} })]);
}

export function asksBelowCrash<M>(h: Html.H<M>, crash: string) {
	return h.section
		.attr("aria-label", "Tell us what happened")
		.style({ boxSizing: "border-box", margin: "0 auto", maxWidth: "32rem", padding: "0 1.5rem 2rem" })
		.children(FeedbackForm(h, { props: { crash } }));
}

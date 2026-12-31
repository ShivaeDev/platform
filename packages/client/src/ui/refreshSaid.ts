import type { Html } from "effect/ui/html";
import type { Answers } from "#ui/answers.ts";
import { UNSEEN } from "#ui/unseen.ts";

// Whoever sees the page sees the new answers. A failed refresh has a notice of its own.
export function refreshSaid<M>(h: Html.H<M>, answers: Answers) {
	return h.p
		.attrs({ "aria-live": "polite", style: UNSEEN })
		.children(answers._tag === "Read" && !answers.waiting && !answers.stale ? "Up to date." : "");
}

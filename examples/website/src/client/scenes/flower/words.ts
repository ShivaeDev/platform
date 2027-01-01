import type { Html } from "effect/ui/html";
import { type AppOrder, cleanWish, promptFor } from "#client/scenes/AppOrder.ts";
import { CopyPrompt } from "#client/scenes/CopyPrompt.ts";
import { sheetFrame } from "#client/sheetFrame.ts";

// The headline beside the flower. It invites the visitor to draw, and once their flower is saved it reveals that they have just used Platform.
export function flowerHeadline<M>(h: Html.H<M>, isRevealed: boolean) {
	return sheetFrame(h, "flower-words").children(
		h.h2
			.key(isRevealed ? "reveal" : "invitation")
			.class(isRevealed && "landing-headline")
			.children(
				isRevealed
					? ["You just used", h.br, "Platform.", h.small("An ", h.em("agent"), " built this page with it.")]
					: ["Don’t read.", h.br, "Draw."],
			),
	);
}

// The prompt for the app that the visitor asked for in the first scene, to copy and give to their agent. It comes with the reveal.
export function flowerPrompt<M>(h: Html.H<M>, isRevealed: boolean, order: typeof AppOrder.Type) {
	return sheetFrame(h, "flower-end").children(
		isRevealed
			&& h.div
				.class("app-prompt", "short-app-prompt")
				.children(
					h.p("Build me an app with Platform. It ", h.span.class("wish").children(cleanWish(order)), "."),
					CopyPrompt(h, { props: { text: promptFor(order), words: "Copy" } }),
				),
	);
}

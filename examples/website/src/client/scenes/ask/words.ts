import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { type AppOrder, DEFAULT_WISH, FEATURE_SENTENCES, Feature, promptFor } from "#client/scenes/AppOrder.ts";
import { trackTypedWish } from "#client/scenes/ask/trackTypedWish.ts";
import { CopyPrompt } from "#client/scenes/CopyPrompt.ts";
import { sheetFrame } from "#client/sheetFrame.ts";

const FEATURE_LABELS: Record<Feature, string> = { bell: "reminders", chart: "chart", live: "live", login: "log-in", phone: "phone" };

interface AskWordsProps<M> {
	readonly onPressFeature: (feature: Feature) => M;
	readonly onTypeWish: (wish: string) => M;
	readonly order: typeof AppOrder.Type;
}

function wishField<M>(h: Html.H<M>, onTypeWish: AskWordsProps<M>["onTypeWish"]) {
	return h.span
		.class("wish", "wish-input")
		.attrs({ "aria-label": "What your app does", contenteditable: "plaintext-only", role: "textbox", spellcheck: "false" })
		.onMount(trackTypedWish().pipe(Mount.map(onTypeWish)))
		.children(DEFAULT_WISH);
}

function featureButtons<M>(h: Html.H<M>, { onPressFeature, order }: Pick<AskWordsProps<M>, "onPressFeature" | "order">) {
	return Feature.literals.map((feature) => {
		const isAdded = order.features.includes(feature);
		return Button(h, FEATURE_LABELS[feature], { icon: (icon) => icon.i(isAdded ? "✓" : "+"), variant: isAdded ? "outline" : "default" })
			.key(feature)
			.attr("aria-pressed", `${isAdded}`)
			.on("click", onPressFeature(feature));
	});
}

// The words of the first scene: the headline, a slip of paper with the prompt for the visitor's coding agent, and the buttons that add features to
// it.
export function askWords<M>(h: Html.H<M>, { onPressFeature, onTypeWish, order }: AskWordsProps<M>) {
	const { features } = order;
	const hasAllFeatures = features.length === Feature.literals.length;
	return sheetFrame(h, "ask-words").children(
		h.h1("Platform is", h.br, "not for you.", h.small("It’s for ", h.em("your agent."))),
		h.div.class("app-prompt", hasAllFeatures && "has-all-features").children(
			h.p(
				"Build me an app with Platform. It ",
				wishField(h, onTypeWish),
				".",
				features.map((feature) => h.span.key(feature).children(" ", h.mark(FEATURE_SENTENCES[feature]))),
			),
			h.div
				.class("app-prompt-footer")
				.children(h.small("pnpm create @shivaedev/app"), CopyPrompt(h, { props: { text: promptFor(order), words: "Copy" } })),
		),
		h.div.class("feature-buttons").attrs({ "aria-label": "Ask for more", role: "group" }).children(featureButtons(h, { onPressFeature, order })),
	);
}

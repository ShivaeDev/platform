import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import { bloom } from "#client/scenes/flower/bloom.ts";
import { flowerHead, type Head } from "#client/scenes/flower/head.ts";
import { neighbours, standing } from "#client/scenes/flower/neighbours.ts";
import type { Flower } from "#modules/chalk/Flower.ts";
import type { Face } from "#modules/chalk/shapes.ts";

interface Stage extends Head {
	readonly isWatched: boolean;
	readonly me: typeof Face.Type | undefined;
	readonly newest: readonly (typeof Flower.Type)[];
}

function jar<M>(h: Html.H<M>, petals: Head["petals"]) {
	return h.g
		.key("jar")
		.class("jar")
		.children(
			art(h, "jar"),
			h.g
				.attr("transform", "translate(188 367) scale(.021)")
				.class("chalked", "grainy")
				.children(bloom(h, petals), h.circle.class("eye").attr("r", "170")),
		);
}

// What the page has just done for them, each beside the thing that it is about.
function says<M>(h: Html.H<M>, isWatched: boolean) {
	const [who, how] = isWatched ? ["they saw", "it live"] : ["everybody", "sees it"];
	return h.g
		.key("says")
		.class("says", "grainy")
		.children(
			h.g
				.class("told")
				.children(h.svgText.attrs({ x: "110", y: "356" }).children("you’re"), h.svgText.attrs({ x: "110", y: "376" }).children("logged in")),
			h.svgText.class("told", "second").attrs({ x: "254", y: "376" }).children("saved"),
			h.g
				.class("told", "third")
				.children(h.svgText.attrs({ x: "322", y: "126" }).children(who), h.svgText.attrs({ x: "322", y: "146" }).children(how)),
		);
}

export function flowerStage<M>(h: Html.H<M>, { isWatched, me, newest, ...head }: Stage) {
	const theirs = newest.filter(({ by }) => by.id !== me?.id);
	return h.svg
		.attrs({
			"aria-label": "A flower bed. Visitors have drawn the flowers on their stems, and the tallest stem waits for yours.",
			role: "img",
			viewBox: "0 0 376 414",
		})
		.children(
			jar(h, head.petals),
			neighbours(h, theirs),
			art(h, "stem").class("tallest"),
			h.circle.class("sinks").attr("r", "7"),
			flowerHead(h, head),
			me !== undefined
				&& h.g
					.key("me")
					.class("me")
					.children(standing(h, me, 136)),
			says(h, isWatched),
		);
}

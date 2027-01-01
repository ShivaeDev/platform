import { Duration, Schema } from "effect";
import type { Html } from "effect/ui/html";
import { BUCKET_SLICES, BUCKET_SLICES_PER_SECOND, BUCKET_TOKENS } from "#modules/chalk/bucket.ts";

// How many slices the visitor had after their last save. The server says it with each answer.
export const Bucket = Schema.Struct({ isEmpty: Schema.Boolean, left: Schema.Int, saves: Schema.Int });

export const REFILLS = Duration.seconds(BUCKET_SLICES / BUCKET_SLICES_PER_SECOND);
const SAVES = BUCKET_TOKENS * BUCKET_SLICES;
export const FULL: typeof Bucket.Type = { isEmpty: false, left: SAVES, saves: 0 };

export function tookToken({ saves }: typeof Bucket.Type, left: number): typeof Bucket.Type {
	return { isEmpty: left === 0, left, saves: saves + 1 };
}

// The token next to the bucket is the one that is eaten. Its slices grow back, and once it is whole it drops in and the next one grows, until the
// bucket is full. All of it is CSS that a new key starts over with each save.
export function bucket<M>(h: Html.H<M>, { isEmpty, left, saves }: typeof Bucket.Type) {
	const begun = Math.max(1, Math.ceil(left / BUCKET_SLICES));
	const slices = left - (begun - 1) * BUCKET_SLICES;
	const tokens = Array.from({ length: BUCKET_TOKENS }, (_, index) =>
		h.i.key(`${index}`).style({ "--drops": `${(Math.min(SAVES, (index + 1) * BUCKET_SLICES + 1) - left) / BUCKET_SLICES_PER_SECOND}s` }),
	);
	const pizza = h.svg
		.class("pizza")
		.attr("viewBox", "0 0 20 20")
		.style({
			"--full": `${(SAVES - left) / BUCKET_SLICES_PER_SECOND}s`,
			"--grows": `${BUCKET_SLICES / BUCKET_SLICES_PER_SECOND}s`,
			"--more": `${BUCKET_TOKENS - begun + 1}`,
			"--starts": `${(1 - slices) / BUCKET_SLICES_PER_SECOND}s`,
		})
		.children(
			h.circle.attrs({ cx: "10", cy: "10", pathLength: `${BUCKET_SLICES}`, r: "5" }),
			h.path.attr("d", "M10 0V20M0 10H20M3 3L17 17M17 3L3 17"),
		);
	return h.div
		.key("bucket")
		.class("saves", isEmpty && "empty")
		.children(
			h.dt(isEmpty ? "Empty. You can draw again once a token is whole" : "tokens. Each save eats a slice"),
			h.dd
				.key(`${saves}`)
				.children(
					h.span.class("bucket").attr("aria-hidden", "true").children(tokens),
					h.span.class("plate").attr("aria-hidden", "true").children(pizza),
					h.span.class("kit-hidden").children(`${left} of ${SAVES} slices left`),
				),
		);
}

export function rim<M>(h: Html.H<M>, { isEmpty, left, saves }: typeof Bucket.Type) {
	return h.i
		.key(`rim-${saves}`)
		.class("rim", isEmpty && "empty")
		.attr("aria-hidden", "true")
		.style({ "--full": `${(SAVES - left) / BUCKET_SLICES_PER_SECOND}s`, "--left": `${left / SAVES}` });
}

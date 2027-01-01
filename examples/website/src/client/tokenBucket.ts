import { Duration, Schema } from "effect";
import type { Html } from "effect/ui/html";
import { BUCKET_SLICES_PER_TOKEN, BUCKET_SLICES_REFILLED_PER_SECOND, BUCKET_TOKENS } from "#modules/chalk/bucket.ts";

// The visitor's rate limit: a bucket of tokens, each cut into 8 slices like a pizza. A save costs one slice, and slices grow back with time.
// This is the state right after the last save, as the server answered it. CSS animates the refill from there.
export const TokenBucket = Schema.Struct({ isEmpty: Schema.Boolean, saveCount: Schema.Int, slicesLeft: Schema.Int });

export const TOKEN_REFILL_TIME = Duration.seconds(BUCKET_SLICES_PER_TOKEN / BUCKET_SLICES_REFILLED_PER_SECOND);
const MAX_SLICES = BUCKET_TOKENS * BUCKET_SLICES_PER_TOKEN;
const CUTS_BETWEEN_SLICES = "M10 0V20M0 10H20M3 3L17 17M17 3L3 17";

export const FULL_BUCKET: typeof TokenBucket.Type = { isEmpty: false, saveCount: 0, slicesLeft: MAX_SLICES };

export function updateBucket({ saveCount }: typeof TokenBucket.Type, slicesLeft: number): typeof TokenBucket.Type {
	return { isEmpty: slicesLeft === 0, saveCount: saveCount + 1, slicesLeft };
}

function cssRefillTime(slices: number) {
	return `${slices / BUCKET_SLICES_REFILLED_PER_SECOND}s`;
}

function tokensInBucket<M>(h: Html.H<M>, slicesLeft: number) {
	return Array.from({ length: BUCKET_TOKENS }, (_, index) => {
		const slicesWhenWhole = (index + 1) * BUCKET_SLICES_PER_TOKEN;
		const slicesWhenNextTokenStarts = Math.min(MAX_SLICES, slicesWhenWhole + 1);
		return h.i.key(`${index}`).style({ "--time-until-in-bucket": cssRefillTime(slicesWhenNextTokenStarts - slicesLeft) });
	});
}

function growingToken<M>(h: Html.H<M>, slicesLeft: number) {
	const tokenNumber = Math.max(1, Math.ceil(slicesLeft / BUCKET_SLICES_PER_TOKEN));
	const slicesOfToken = slicesLeft - (tokenNumber - 1) * BUCKET_SLICES_PER_TOKEN;
	return h.svg
		.class("growing-token")
		.attr("viewBox", "0 0 20 20")
		.style({
			"--growth-delay": cssRefillTime(1 - slicesOfToken),
			"--time-until-full": cssRefillTime(MAX_SLICES - slicesLeft),
			"--token-refill-time": cssRefillTime(BUCKET_SLICES_PER_TOKEN),
			"--tokens-to-grow": `${BUCKET_TOKENS - tokenNumber + 1}`,
		})
		.children(h.circle.attrs({ cx: "10", cy: "10", pathLength: `${BUCKET_SLICES_PER_TOKEN}`, r: "5" }), h.path.attr("d", CUTS_BETWEEN_SLICES));
}

// The token next to the bucket is the one that loses slices and grows them back. Once whole it drops into the bucket and the next one grows.
// `saveCount` is the key, so that each save starts the animations over.
export function tokenBucket<M>(h: Html.H<M>, { isEmpty, saveCount, slicesLeft }: typeof TokenBucket.Type) {
	return h.div
		.key("token-bucket")
		.class("token-bucket", isEmpty && "is-empty")
		.children(
			h.dt(isEmpty ? "Empty. You can draw again once a token is whole" : "tokens. Each save eats a slice"),
			h.dd
				.key(`${saveCount}`)
				.children(
					h.span.class("bucket").attr("aria-hidden", "true").children(tokensInBucket(h, slicesLeft)),
					h.span.class("growing-token-plate").attr("aria-hidden", "true").children(growingToken(h, slicesLeft)),
					h.span.class("kit-hidden").children(`${slicesLeft} of ${MAX_SLICES} slices left`),
				),
		);
}

export function tokenRing<M>(h: Html.H<M>, { saveCount, slicesLeft }: typeof TokenBucket.Type) {
	return h.i
		.key(`token-ring-${saveCount}`)
		.class("token-ring")
		.attr("aria-hidden", "true")
		.style({ "--filled-fraction": `${slicesLeft / MAX_SLICES}`, "--time-until-full": cssRefillTime(MAX_SLICES - slicesLeft) });
}

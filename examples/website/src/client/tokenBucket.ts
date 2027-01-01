import { Duration, Schema } from "effect";
import type { Html } from "effect/ui/html";
import { SAVES_IN_FULL_BUCKET, SAVES_PER_TOKEN, SAVES_REFILLED_PER_SECOND } from "#modules/chalk/saves.ts";

// The visitor's rate limit, drawn as a bucket of tokens and, around the chalk button, as a ring. Each token is cut into 8 slices like a pizza: a save
// takes one, and they grow back. This is the state right after the last save, as the server answered it. CSS animates the refill from there.
export const RateLimit = Schema.Struct({ isUsedUp: Schema.Boolean, saveCount: Schema.Int, savesLeft: Schema.Int });

export const WAIT_AFTER_BUCKET_IS_EMPTY = Duration.seconds(SAVES_PER_TOKEN / SAVES_REFILLED_PER_SECOND);
const BUCKET_TOKENS = SAVES_IN_FULL_BUCKET / SAVES_PER_TOKEN;
const CUTS_BETWEEN_SLICES = "M10 0V20M0 10H20M3 3L17 17M17 3L3 17";

export const UNUSED_RATE_LIMIT: typeof RateLimit.Type = { isUsedUp: false, saveCount: 0, savesLeft: SAVES_IN_FULL_BUCKET };

export function updateRateLimit({ saveCount }: typeof RateLimit.Type, savesLeft: number): typeof RateLimit.Type {
	return { isUsedUp: savesLeft === 0, saveCount: saveCount + 1, savesLeft };
}

function cssRefillTime(saves: number) {
	return `${saves / SAVES_REFILLED_PER_SECOND}s`;
}

function tokensInBucket<M>(h: Html.H<M>, savesLeft: number) {
	return Array.from({ length: BUCKET_TOKENS }, (_, index) => {
		const savesWhenWhole = (index + 1) * SAVES_PER_TOKEN;
		const savesWhenItDropsIn = Math.min(SAVES_IN_FULL_BUCKET, savesWhenWhole + 1);
		return h.i.key(`${index}`).style({ "--time-until-in-bucket": cssRefillTime(savesWhenItDropsIn - savesLeft) });
	});
}

function growingToken<M>(h: Html.H<M>, savesLeft: number) {
	const tokenNumber = Math.max(1, Math.ceil(savesLeft / SAVES_PER_TOKEN));
	const slicesOfToken = savesLeft - (tokenNumber - 1) * SAVES_PER_TOKEN;
	const slicesGrownBack = slicesOfToken - 1;
	return h.svg
		.class("growing-token")
		.attr("viewBox", "0 0 20 20")
		.style({
			"--growth-delay": cssRefillTime(-slicesGrownBack),
			"--time-until-full": cssRefillTime(SAVES_IN_FULL_BUCKET - savesLeft),
			"--token-refill-time": cssRefillTime(SAVES_PER_TOKEN),
			"--tokens-to-grow": `${BUCKET_TOKENS - tokenNumber + 1}`,
		})
		.children(h.circle.attrs({ cx: "10", cy: "10", pathLength: `${SAVES_PER_TOKEN}`, r: "5" }), h.path.attr("d", CUTS_BETWEEN_SLICES));
}

// The token next to the bucket is the one that loses slices and grows them back. Once the next one begins to grow, it drops into the bucket.
// A delay below zero starts a CSS animation partway, at the slices that are there already; it begins with one slice.
// `saveCount` is the key, so that each save starts the animations over.
export function tokenBucket<M>(h: Html.H<M>, { isUsedUp, saveCount, savesLeft }: typeof RateLimit.Type) {
	return h.div
		.key("token-bucket")
		.class("token-bucket", isUsedUp && "is-empty")
		.children(
			h.dt(isUsedUp ? "Empty. You can draw again once a token is whole" : "tokens. Each save eats a slice"),
			h.dd
				.key(`${saveCount}`)
				.children(
					h.span.class("bucket").attr("aria-hidden", "true").children(tokensInBucket(h, savesLeft)),
					h.span.class("growing-token-plate").attr("aria-hidden", "true").children(growingToken(h, savesLeft)),
					h.span.class("kit-hidden").children(`${savesLeft} of ${SAVES_IN_FULL_BUCKET} slices left`),
				),
		);
}

export function tokenRing<M>(h: Html.H<M>, { saveCount, savesLeft }: typeof RateLimit.Type) {
	return h.i
		.key(`token-ring-${saveCount}`)
		.class("token-ring")
		.attr("aria-hidden", "true")
		.style({ "--filled-fraction": `${savesLeft / SAVES_IN_FULL_BUCKET}`, "--time-until-full": cssRefillTime(SAVES_IN_FULL_BUCKET - savesLeft) });
}

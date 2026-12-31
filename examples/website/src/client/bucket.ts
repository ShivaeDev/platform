import { Schema } from "effect";
import type { Html } from "effect/ui/html";
import { BUCKET_DRIPS_PER_SECOND, BUCKET_HOLDS } from "#modules/chalk/bucket.ts";

// How full the visitor's bucket was after their last save. The server says it with each answer.
export const Bucket = Schema.Struct({ isEmpty: Schema.Boolean, left: Schema.Int, saves: Schema.Int });

export const FULL: typeof Bucket.Type = { isEmpty: false, left: BUCKET_HOLDS, saves: 0 };

export function tookToken({ saves }: typeof Bucket.Type, left: number): typeof Bucket.Type {
	return { isEmpty: left === 0, left, saves: saves + 1 };
}

// The tokens that are gone drop in again one by one, as fast as the server fills the bucket. A new key starts that over with each save.
export function bucket<M>(h: Html.H<M>, { isEmpty, left, saves }: typeof Bucket.Type) {
	const tokens = Array.from({ length: BUCKET_HOLDS }, (_, index) =>
		h.i.key(`${index}`).style({ "--drops": `${(index - left + 1) / BUCKET_DRIPS_PER_SECOND}s` }),
	);
	return h.div
		.key("bucket")
		.class("saves", isEmpty && "empty")
		.children(
			h.dt(isEmpty ? "Empty, so your saves wait for the next drop" : `saves in your bucket, ${BUCKET_DRIPS_PER_SECOND} drop in each second`),
			h.dd
				.key(`${saves}`)
				.children(
					h.span.class("bucket").attr("aria-hidden", "true").children(tokens),
					saves > 0 && h.i.class("spent").attr("aria-hidden", "true"),
					h.span.class("kit-hidden").children(`${left} of ${BUCKET_HOLDS} left`),
				),
		);
}

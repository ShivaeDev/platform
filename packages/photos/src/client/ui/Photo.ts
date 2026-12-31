import { Schema } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html, HtmlMount } from "effect/ui/html";
import { idOf } from "@shivaedev/kit/naming/idOf.ts";
import { Picture } from "#client/ui/Picture.ts";
import type { PhotoRef } from "#PhotoRef.ts";

const Message = UiSchema.TaggedEnum({ CameNear: { near: Schema.Boolean } });

const Seen = Html.component({
	message: Message,
	model: Schema.Struct({ seen: Schema.Boolean }),
	name: "Photo",
	props: Schema.Struct({ alt: Schema.String, id: Schema.String }),
}).make({
	init: () => ({ seen: false }),
	update: ($, { near }) => (near ? $.set({ seen: true }) : $.model),
	view: (h, { seen }) =>
		h.div
			.style({ height: "100%" })
			.onMount(HtmlMount.OnScreen({ rootMargin: "600px" }).pipe(Mount.map((near) => Message.CameNear({ near }))))
			.children(seen && Picture(h, { key: h.props.id, props: h.props })),
});

// Returns its box, which has the photo's own shape until the page chains another one onto it. A page with many loads each one only when
// somebody comes near it.
export function Photo<M>(h: Html.H<M>, alt: string, { height, id, width }: PhotoRef) {
	return h.div
		.style({ aspectRatio: `${width} / ${height}`, overflow: "hidden" })
		.children(Seen(h, { key: idOf(h, "photo", id), props: { alt, id } }));
}

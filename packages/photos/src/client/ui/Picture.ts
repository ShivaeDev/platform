import { Option, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { pictureOf } from "#client/pictureOf.ts";
import { chosenPhoto } from "#client/ui/chosenPhoto.ts";

// The server does not have a photo yet that is still on its way, so the page shows its own.
const shownPicture = Atom.family((id: string) =>
	Atom.readable(
		(get) => {
			const chosen = get(chosenPhoto(id));
			if (chosen === null || (chosen.url === null && !chosen.sending)) {
				return get(pictureOf(id));
			}
			return chosen.url === null ? AsyncResult.initial(true) : AsyncResult.success(chosen.url);
		},
		(refresh) => refresh(pictureOf(id)),
	),
);
const Pictures = UiAtom.family(shownPicture, { name: "Pictures" });
const Message = UiSchema.TaggedEnum({ Retried: {} });

const FILLS = { display: "block", height: "100%", objectFit: "cover", width: "100%" } as const;
const FAILED = "Could not load this photo. Try again.";

// A photo that fills its place. All places that show it share one load.
export const Picture = Html.component({
	message: Message,
	model: Schema.Null,
	name: "Picture",
	props: Schema.Struct({ alt: Schema.String, id: Schema.String }),
	reads: { picture: { provider: Pictures, select: (_: unknown, { id }: { readonly id: string }) => id } },
}).make({
	init: () => null,
	update: ($) => $.run(Pictures.refresh($.props.id)),
	view: (h) => {
		const { picture } = h.reads;
		const { alt } = h.props;
		const url = AsyncResult.value(picture);
		if (Option.isSome(url)) {
			return h.img.attrs({ alt, src: url.value }).style(FILLS);
		}
		if (!AsyncResult.isFailure(picture)) {
			return h.div.attr("aria-busy", "true").style(FILLS);
		}
		if (Option.exists(AsyncResult.error(picture), ({ _tag }) => _tag === "NotFound")) {
			return h.div.attrs({ "aria-label": `${alt}: this photo is not there`, role: "img" }).style(FILLS);
		}
		return h.button
			.attrs({ "aria-label": `${alt}: ${FAILED}`, title: FAILED, type: "button" })
			.style(FILLS)
			.on("click", Message.Retried())
			.children("↻");
	},
});

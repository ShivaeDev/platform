import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { ForSignedIn } from "@shivaedev/client/ui/needs.ts";
import type { Edit, Own } from "@shivaedev/form/ui/types/ownControl.ts";
import type { ShownIn, Shows } from "@shivaedev/form/ui/types/Shows.ts";
import { type AnyButton, addsTile, type PickedPhotos } from "#client/ui/addsTile.ts";
import { ChosenPhotos } from "#client/ui/ChosenPhotos.ts";
import { photoTiles, type Tiles } from "#client/ui/photoTiles.ts";
import { told } from "#client/ui/told.ts";

interface PhotoField extends Pick<Own<never, "PhotoId by photoPicker">, "given" | "~kind"> {
	readonly many: boolean;
}

type Look<C extends View.Content<never, unknown>> = (h: Html.H<never>, picker: PickedPhotos<AtomRegistry>) => C;
// A look without the chosen photos would send one that nobody sees or can take back.
type Whole<R> = "photos" extends ShownIn<R> ? Drawn<Exclude<R, Shows<"photos">>> : { readonly "the look leaves out": "photos" };
type Drawn<R> = View.BuilderRef<never, AtomRegistry | ForSignedIn | R>;

function chosen(ids: readonly string[], many: boolean): Edit {
	return (now) => (many ? [...now, ...ids] : ids);
}

function removed(id: string, many: boolean): Edit {
	return (now, before) => (many || before.includes(id) ? now.filter((each) => each !== id) : before);
}

function ownLook(h: Html.H<never>, tiles: Tiles, adds: ReturnType<typeof addsTile>) {
	return photoTiles(h, tiles, tiles.many || tiles.photos.length === 0 ? { after: adds } : { upon: adds });
}

// Draws a field of a form that holds one photo or several: `item.photoId.draw("Photo", photoPicker)`. An app may give its own look, which may
// hold other fields of the form as well.
export function photoPicker<C extends View.Content<never, unknown>>(field: PhotoField, look: Look<C>): Whole<View.Requirements<C>>;
export function photoPicker(field: PhotoField): Drawn<Shows<"a control">>;
export function photoPicker({ given, many }: PhotoField, look?: Look<View.Content<never, unknown>>): unknown {
	return given((h, { attributes, change, place, texts }) => {
		const { "aria-describedby": describedBy, "aria-invalid": invalid } = attributes;
		return ChosenPhotos(h, {
			key: attributes.id,
			onEmit: { Chosen: ({ ids }) => change(chosen(ids, many)), Removed: ({ id }) => change(removed(id, many)) },
			props: { ids: texts, many, place },
			view: ({ adds: opens, ...rest }) => {
				const tiles = { ...rest, many };
				const count = tiles.photos.length;
				function adds(button: AnyButton) {
					return opens(button).attrs({ "aria-describedby": describedBy, "aria-invalid": invalid });
				}
				return h.div
					.style({ display: "contents" })
					.children(
						look === undefined
							? ownLook(h, tiles, addsTile(h, many, { adds, count }))
							: look(h, { adds, count, photos: count === 0 ? [] : photoTiles(h, tiles) }),
						h.div.class("kit-hidden").attr("role", "status").children(told(tiles)),
					);
			},
		});
	});
}

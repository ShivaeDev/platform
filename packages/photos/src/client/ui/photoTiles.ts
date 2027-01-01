import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { XIcon } from "@shivaedev/icon/XIcon.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import type { AnyButton } from "#client/ui/addsTile.ts";
import type { ChosenPhoto } from "#client/ui/chosenPhoto.ts";
import { Picture } from "#client/ui/Picture.ts";
import { altOf } from "#client/ui/told.ts";

export interface Tiles {
	readonly many: boolean;
	readonly photos: readonly (Partial<ChosenPhoto> & { readonly id: string })[];
	readonly removes: (button: AnyButton, id: string) => View.BuilderRef<never>;
	readonly retries: (button: AnyButton, id: string) => View.BuilderRef<never>;
}

interface Beside<R> {
	readonly after?: View.Content<never, R>;
	readonly upon?: View.Content<never, R>;
}

// The photos of a field. Several that did not arrive for one reason say it once, below them, where there is room to read it.
export function photoTiles<R = never>(h: Html.H<never>, { many, photos, removes, retries }: Tiles, { after, upon }: Beside<R> = {}) {
	const problems = new Set(photos.flatMap(({ problem }) => problem ?? []));
	function tile({ id, problem = null, sending = false, url = null }: Tiles["photos"][number], index: number) {
		const which = many ? `photo ${index + 1}` : "the photo";
		return h.li
			.key(id)
			.class("kit-tile")
			.attrs({ "aria-busy": sending ? "true" : undefined, "data-failed": problem === null ? undefined : "" })
			.children(
				Picture(h, { key: id, props: { alt: altOf(many, index), id } }),
				removes(IconButton(h, `Remove ${which}`, { icon: XIcon }), id),
				// One that this device cannot read stays unreadable.
				problem !== null
					&& url !== null
					&& retries(Button(h, "Try again", { size: "sm" }).attr("aria-label", many ? `Try again with ${which}` : undefined), id),
				upon,
			);
	}
	return h.div
		.class("kit-tiles")
		.attr("data-one", many ? undefined : "")
		.children(
			photos.length > 0 && h.ul.attr("aria-label", "Chosen").children(photos.map(tile)),
			after,
			[...problems].map((problem) => h.p.key(problem).class("kit-error").children(problem)),
		);
}

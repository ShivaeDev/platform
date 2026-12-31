import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Shows } from "@shivaedev/form/ui/types/Shows.ts";
import { CameraIcon } from "@shivaedev/icon/CameraIcon.ts";
import { ImageUpIcon } from "@shivaedev/icon/ImageUpIcon.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";

export type AnyButton = Html.Element<never, never, Html.EventsOf<"button">, HTMLButtonElement, "button">;

export interface PickedPhotos<R = never> {
	// Goes on the button that opens the camera or the photos.
	readonly adds: (button: AnyButton) => View.BuilderRef<never, Shows<"a control">>;
	readonly count: number;
	// Each chosen photo with what a person can do about it, and below them why one did not arrive. Nothing while there is none.
	readonly photos: View.Content<never, R | Shows<"photos">> | readonly [];
}

export function addsTile(h: Html.H<never>, many: boolean, { adds, count }: Omit<PickedPhotos, "photos">) {
	return !many && count > 0
		? adds(IconButton(h, "Choose another photo", { icon: ImageUpIcon }))
		: h.div.class("kit-tile").children(adds(Button(h, many ? "Add photos" : "Add a photo", { icon: CameraIcon, variant: "outline" })));
}

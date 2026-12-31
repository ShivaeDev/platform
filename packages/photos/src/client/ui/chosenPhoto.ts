import * as Atom from "effect/reactivity/Atom";

export interface ChosenPhoto {
	// Why it has not arrived.
	readonly problem: string | null;
	readonly sending: boolean;
	readonly url: string | null;
}

// What this page knows of a photo that somebody chose here. It is forgotten once the photo has arrived and no page shows it any more.
export const chosenPhoto = Atom.family((_id: string) => Atom.make<ChosenPhoto | null>(null));

export const chosenPhotos = Atom.family((ids: readonly string[]) => Atom.make((get) => ids.map((id) => ({ ...get(chosenPhoto(id)), id }))));

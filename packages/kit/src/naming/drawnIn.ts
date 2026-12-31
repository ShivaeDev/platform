import { ambient } from "#adapters/ambient.ts";

const place = ambient("");

export const placeNow = place.now;

export function placeIn(name: string) {
	return `${place.now()}/${name}`;
}

// What opens is drawn again without the page around it, so its controls are told apart among themselves.
export function drawnIn<C>(at: string, draw: () => C): C {
	return place.within(at, draw);
}
